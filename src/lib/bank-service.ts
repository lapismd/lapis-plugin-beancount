import type { PluginServices, PluginServiceValue } from "@lapis-notes/api";

export interface BankProject {
  id: string;
  entry: string;
}
export interface BankConnection {
  id: string;
  accounts: {
    id: string;
    sourceAccount: string;
    defaultCurrency: string | null;
  }[];
  config: {
    syncStartDate?: string;
    lookbackDays?: number;
    includePending?: boolean;
  };
}
export type BankCollection = "connections" | "transactions" | "operations";
export interface BankRow {
  id: string;
  value: PluginServiceValue;
}
function object(
  value: PluginServiceValue,
): value is Record<string, PluginServiceValue> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function invalid(): never {
  throw new Error("The native bank service returned an invalid response.");
}

/** Only projects selected in the owning vault may construct this adapter.
 * Calls have no provider fetch, credential read, persistence fallback or retry.
 */
export class BankService {
  constructor(
    private readonly services: () => PluginServices,
    private readonly project: BankProject,
  ) {}

  private call(
    operation: string,
    input: Record<string, PluginServiceValue>,
    signal?: AbortSignal,
  ) {
    signal?.throwIfAborted();
    return this.services().call(
      {
        service: "beancount",
        version: 1,
        operation,
        input: {
          ...input,
          project: { id: this.project.id, entry: this.project.entry },
        },
      },
      { signal },
    );
  }

  async credentialStatus(source: string, signal?: AbortSignal) {
    const result = await this.call("credential.status", { source }, signal);
    if (!object(result) || typeof result.configured !== "boolean") invalid();
    return result.configured;
  }

  async storeCredential(
    source: string,
    value: string | null,
    signal?: AbortSignal,
  ) {
    const result = await this.call("credential.set", { source, value }, signal);
    if (!object(result) || result.configured !== (value !== null)) invalid();
    return result.configured;
  }

  async configure(connection: BankConnection, signal?: AbortSignal) {
    const result = await this.call(
      "connection.configure",
      {
        connection: {
          id: connection.id,
          accounts: connection.accounts.map((account) => ({ ...account })),
          config: { ...connection.config },
        },
      },
      signal,
    );
    if (!object(result) || result.configured !== true) invalid();
  }

  async discover(source: string, signal?: AbortSignal) {
    const result = await this.call("accounts.discover", { source }, signal);
    if (
      !Array.isArray(result) ||
      !result.every(
        (account) =>
          object(account) &&
          typeof account.id === "string" &&
          typeof account.name === "string",
      )
    )
      invalid();
    return result as {
      id: string;
      name: string;
      [key: string]: PluginServiceValue;
    }[];
  }

  async syncAccount(source: string, account: string, signal?: AbortSignal) {
    const result = await this.call("account.sync", { source, account }, signal);
    if (
      !object(result) ||
      typeof result.operationId !== "string" ||
      !result.operationId
    )
      invalid();
    return result.operationId;
  }

  /** A changed version fails the complete read; partial observations never publish. */
  async rows(
    collection: BankCollection,
    signal?: AbortSignal,
  ): Promise<BankRow[]> {
    const rows: BankRow[] = [];
    const seen = new Set<string>();
    let cursor: string | null = null;
    let version: string | undefined;
    let total: number | undefined;
    do {
      const result = await this.call(
        "snapshot.page",
        { collection, cursor, limit: 100 },
        signal,
      );
      if (
        !object(result) ||
        typeof result.version !== "string" ||
        !result.version ||
        !Array.isArray(result.items) ||
        result.items.length > 100 ||
        typeof result.total !== "number" ||
        !Number.isSafeInteger(result.total) ||
        result.total < 0 ||
        !(
          result.next === null ||
          (typeof result.next === "string" && result.next.length > 0)
        ) ||
        result.items.some(
          (row) =>
            !object(row) || typeof row.id !== "string" || !("value" in row),
        ) ||
        (version !== undefined && version !== result.version) ||
        (total !== undefined && total !== result.total)
      )
        invalid();
      version = result.version;
      total = result.total;
      for (const row of result.items as unknown as BankRow[]) {
        if (seen.has(row.id)) invalid();
        seen.add(row.id);
        rows.push(row);
      }
      if (
        rows.length > total ||
        (result.next !== null && result.items.length === 0)
      )
        invalid();
      cursor = result.next;
      if (cursor !== null && cursor !== `${version}:${rows.length}`) invalid();
    } while (cursor !== null);
    if (rows.length !== total) invalid();
    return rows;
  }
}
