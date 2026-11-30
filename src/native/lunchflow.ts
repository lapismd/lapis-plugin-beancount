import {
  connectorAccountSourceId,
  importIdentity,
} from "@beancount-js/beangulp";
import {
  DEFAULT_BASE_URL,
  LunchflowClient,
  LunchflowNormalizer,
  commitLunchflowSyncState,
  prepareLunchflowFetch,
  type LunchflowConfig,
  type LunchflowSyncState,
} from "@beancount-js/connector-lunchflow";
import { Settings } from "luxon";

interface NetworkRequest {
  url: string;
  method: "GET";
  credential: "api-key";
  headers: { accept: "application/json" };
}
interface NetworkResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}
export interface NativeBankContext {
  action: "discover" | "sync";
  now: string;
  sourceId: string;
  accountId?: string;
  sourceAccount?: string;
  defaultCurrency?: string;
  config?: Pick<
    LunchflowConfig,
    "syncStartDate" | "lookbackDays" | "includePending"
  >;
  checkpoint?: LunchflowSyncState;
  network: { request(request: NetworkRequest): NetworkResponse };
}

/** No raw credential, URL override, filesystem, renderer or ambient fetch port. */
function scopedString(value: unknown, limit: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= limit &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

export async function run(ctx: NativeBankContext) {
  const now = new Date(ctx.now);
  if (
    !["discover", "sync"].includes(ctx.action) ||
    typeof ctx.now !== "string" ||
    !Number.isFinite(now.getTime()) ||
    !scopedString(ctx.sourceId, 128) ||
    (ctx.action === "sync" &&
      (!scopedString(ctx.accountId, 256) ||
        !scopedString(ctx.sourceAccount, 256)))
  )
    throw new Error("Invalid bank operation scope");
  const config = ctx.config ?? {};
  if (
    typeof config !== "object" ||
    Array.isArray(config) ||
    Object.keys(config).some(
      (key) =>
        !["syncStartDate", "lookbackDays", "includePending"].includes(key),
    ) ||
    (config.lookbackDays !== undefined &&
      (!Number.isInteger(config.lookbackDays) ||
        config.lookbackDays < 0 ||
        config.lookbackDays > 90)) ||
    (config.includePending !== undefined &&
      typeof config.includePending !== "boolean") ||
    (config.syncStartDate !== undefined &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(config.syncStartDate) ||
        new Date(config.syncStartDate).toISOString().slice(0, 10) !==
          config.syncStartDate))
  )
    throw new Error("Invalid bank sync configuration");

  // The native engine has no Intl. These algorithms use ISO dates and UTC only.
  Settings.defaultLocale = "en-US";
  Settings.defaultZone = "utc";
  const fetch: typeof globalThis.fetch = async (input) => {
    const response = ctx.network.request({
      url: String(input),
      method: "GET",
      credential: "api-key",
      headers: { accept: "application/json" },
    });
    // Provider diagnostics can contain financial data. Keep errors categorical.
    if (response.status !== 200)
      throw new Error("Bank provider request failed");
    return {
      status: response.status,
      headers: {
        get: (name: string) => response.headers[name.toLowerCase()] ?? null,
      },
      text: async () => response.body,
    } as Response;
  };
  const client = new LunchflowClient({
    // The existing client assembles a header, but the injected fetch ignores it.
    // The host injects the real value for its admitted opaque slot at send time.
    apiKey: "",
    baseUrl: DEFAULT_BASE_URL,
    allowedHosts: ["www.lunchflow.app"],
    fetch,
  });
  try {
    if (ctx.action === "discover") return await client.getAccounts();
    const prepare = prepareLunchflowFetch({
      config: { ...config, secretRef: "native", baseUrl: DEFAULT_BASE_URL },
      sourceId: ctx.sourceId,
      accountId: ctx.accountId,
      syncState: ctx.checkpoint,
      now,
    });
    const records = await client.getAccountTransactions(ctx.accountId!, {
      startDate: prepare.fetchContext.startDate as string,
      includePending: prepare.fetchContext.includePending as boolean,
    });
    const normalizer = new LunchflowNormalizer();
    const transactions = records.map((record) =>
      normalizer.normalize(record, {
        sourceId: connectorAccountSourceId(ctx.sourceId, ctx.accountId!),
        sourceAccount: ctx.sourceAccount!,
        defaultCurrency: ctx.defaultCurrency,
        fetchedAt: now.toISOString(),
      }),
    );
    return {
      records,
      transactions,
      importIds: transactions.map((result) =>
        result.ok ? importIdentity(result.transaction) : null,
      ),
      // A proposal only: the native owner commits this with its fetched records.
      checkpoint: commitLunchflowSyncState({
        previous: ctx.checkpoint,
        prepare,
        now,
      }),
    };
  } catch {
    throw new Error("Bank provider request failed");
  }
}
