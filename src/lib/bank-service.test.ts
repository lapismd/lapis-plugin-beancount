import { expect, it, vi } from "vitest";
import { BankService } from "./bank-service";

function setup(...values: unknown[]) {
  const call = vi.fn();
  for (const value of values) call.mockResolvedValueOnce(value);
  return {
    call,
    bank: new BankService(() => ({ call }), {
      id: "project",
      entry: "ledger/main.beancount",
    }),
  };
}
it("binds every call to the selected project and version-one native service", async () => {
  const { call, bank } = setup({ configured: true });
  expect(await bank.credentialStatus("bank")).toBe(true);
  expect(call.mock.calls[0][0]).toEqual({
    service: "beancount",
    version: 1,
    operation: "credential.status",
    input: {
      source: "bank",
      project: { id: "project", entry: "ledger/main.beancount" },
    },
  });
});
it("sets and deletes write-only credentials without reading them", async () => {
  const { call, bank } = setup({ configured: true }, { configured: false });
  expect(await bank.storeCredential("bank", "synthetic-key")).toBe(true);
  expect(await bank.storeCredential("bank", null)).toBe(false);
  expect(call.mock.calls.map(([request]) => request.operation)).toEqual([
    "credential.set",
    "credential.set",
  ]);
});
it("keeps provider discovery and sync in the native service", async () => {
  const { call, bank } = setup([{ id: "1", name: "Current" }], {
    operationId: "operation",
  });
  expect(await bank.discover("bank")).toEqual([{ id: "1", name: "Current" }]);
  expect(await bank.syncAccount("bank", "1")).toBe("operation");
  expect(call.mock.calls[1][0].input.account).toBe("1");
});
it("collects only complete version-bound snapshots", async () => {
  const { call, bank } = setup(
    {
      version: "one",
      items: [{ id: "a", value: { amount: "1.00" } }],
      next: "one:1",
      total: 2,
    },
    { version: "one", items: [{ id: "b", value: {} }], next: null, total: 2 },
  );
  expect((await bank.rows("transactions")).map(({ id }) => id)).toEqual([
    "a",
    "b",
  ]);
  expect(call.mock.calls[1][0].input.cursor).toBe("one:1");
});
it.each([
  { version: "two", items: [{ id: "b", value: {} }], next: null, total: 2 },
  { version: "one", items: [{ id: "a", value: {} }], next: null, total: 2 },
  { version: "one", items: [], next: null, total: 2 },
  { version: "one", items: [], next: "one:1", total: 2 },
  { version: "one", items: [{ id: "b", value: {} }], next: null, total: 3 },
])("refuses torn, repeated or incomplete observations %j", async (second) => {
  const { bank } = setup(
    {
      version: "one",
      items: [{ id: "a", value: {} }],
      next: "one:1",
      total: 2,
    },
    second,
  );
  await expect(bank.rows("transactions")).rejects.toThrow("invalid response");
});
it("propagates uncertain native failures without replay", async () => {
  const { bank, call } = setup();
  call.mockRejectedValueOnce(Error("Unknown outcome"));
  await expect(bank.syncAccount("bank", "1")).rejects.toThrow(
    "Unknown outcome",
  );
  expect(call).toHaveBeenCalledTimes(1);
});
it("does not open native services for local ledger work or an aborted call", async () => {
  const open = vi.fn(() => {
    throw Error("unavailable");
  });
  const bank = new BankService(open, {
    id: "project",
    entry: "main.beancount",
  });
  expect(open).not.toHaveBeenCalled();
  await expect(
    bank.discover("bank", AbortSignal.abort(Error("Cancelled"))),
  ).rejects.toThrow("Cancelled");
  expect(open).not.toHaveBeenCalled();
  await expect(bank.discover("bank")).rejects.toThrow("unavailable");
  expect(open).toHaveBeenCalledTimes(1);
});
