import { describe, expect, it } from "vitest";
import { run, type NativeBankContext } from "./lunchflow";

function context(overrides: Partial<NativeBankContext> = {}) {
  const requests: unknown[] = [];
  const ctx: NativeBankContext = {
    action: "discover",
    now: "2026-11-30T12:00:00.000Z",
    sourceId: "bank-one",
    network: {
      request(request) {
        requests.push(request);
        return {
          status: 200,
          headers: {},
          body: JSON.stringify({ accounts: [{ id: 1, name: "Current" }] }),
        };
      },
    },
    ...overrides,
  };
  return { ctx, requests };
}

describe("native Lunch Flow algorithms", () => {
  it("discovers through an opaque native credential without reading it", async () => {
    const { ctx, requests } = context();
    expect(await run(ctx)).toEqual([{ id: "1", name: "Current" }]);
    expect(requests).toEqual([
      {
        url: "https://www.lunchflow.app/api/v1/accounts",
        method: "GET",
        credential: "api-key",
        headers: { accept: "application/json" },
      },
    ]);
  });
  it("uses published lookback, normalization and checkpoint algorithms", async () => {
    const { ctx, requests } = context({
      action: "sync",
      accountId: "one/two",
      sourceAccount: "Assets:Bank",
      checkpoint: { lastSyncedAt: "2026-11-29T00:00:00.000Z" },
      network: {
        request(request) {
          requests.push(request);
          return {
            status: 200,
            headers: {},
            body: JSON.stringify({
              transactions: [
                {
                  id: "t1",
                  date: "2026-11-28",
                  amount: "-1,234.50",
                  currency: "gbp",
                  merchant: "Shop",
                },
                {
                  id: "t2",
                  date: "2026-11-29",
                  amount: "1.00",
                  isPending: true,
                },
                { id: "bad", date: "invalid", amount: "0" },
              ],
            }),
          };
        },
      },
    });
    const result = (await run(ctx)) as {
      transactions: unknown[];
      checkpoint: unknown;
    };
    expect(requests).toMatchObject([
      {
        url: "https://www.lunchflow.app/api/v1/accounts/one%2Ftwo/transactions?start_date=2026-11-22&include_pending=true",
      },
    ]);
    expect(result.transactions).toMatchObject([
      {
        ok: true,
        transaction: {
          sourceId: "bank-one:one/two",
          externalId: "t1",
          amount: "-1234.50",
          currency: "GBP",
          status: "posted",
        },
      },
      { ok: true, transaction: { externalId: "t2", status: "pending" } },
      { ok: false },
    ]);
    expect(result).toMatchObject({
      importIds: ["bank-one:one/two:t1", "bank-one:one/two:t2", null],
    });
    expect(result.checkpoint).toMatchObject({
      lastSyncedAt: ctx.now,
      lastStartDate: "2026-11-22",
      syncedAccount: true,
    });
  });
  it("rejects invalid sync scope and unsupported actions before network calls", async () => {
    for (const changes of [
      { action: "write" },
      { action: "sync" },
      { now: "bad" },
      { sourceId: 42 },
      { action: "sync", accountId: 12, sourceAccount: "Assets:Bank" },
      { config: { lookbackDays: -1 } },
    ]) {
      const { ctx, requests } = context(changes as Partial<NativeBankContext>);
      await expect(run(ctx)).rejects.toThrow();
      expect(requests).toHaveLength(0);
    }
  });
  it("refuses hostile transport configuration instead of forwarding it", async () => {
    const { ctx, requests } = context({
      config: { baseUrl: "https://evil.test", secretRef: "raw-key" },
    } as never);
    await expect(run(ctx)).rejects.toThrow();
    expect(requests).toHaveLength(0);
  });
  it("does not return provider error bodies or mint a successful checkpoint", async () => {
    const { ctx } = context({
      network: {
        request: () => ({
          status: 400,
          headers: {},
          body: "private-provider-body",
        }),
      },
    });
    await expect(run(ctx)).rejects.toThrow("Bank provider request failed");
    await expect(run(ctx)).rejects.not.toThrow("private-provider-body");
  });
});
