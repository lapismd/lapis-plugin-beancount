import { describe, expect, it, vi } from "vitest";
import { createVaultProjects } from "./vault-projects";

const entry = "finance/main.beancount";
const input = 'option "title" "Example ledger"\n';

function vault() {
  return {
    getFileByPath: (path: string) => (path === entry ? { path } : null),
    read: async () => input,
    process: vi.fn(),
  } as unknown as Parameters<typeof createVaultProjects>[0];
}

describe("vault project selection", () => {
  it("only restores explicitly selected ledger files for the same vault", async () => {
    const storage = vi.fn(async (_data: unknown) => {});
    const source = createVaultProjects(vault(), undefined, storage);
    await expect(source.listProjects()).resolves.toEqual([]);
    await expect(source.addProject?.("../outside.beancount")).rejects.toThrow(
      "vault-relative",
    );
    expect(storage).not.toHaveBeenCalled();

    const [first, second] = await Promise.all([
      source.addProject?.(entry),
      source.addProject?.(entry),
    ]);
    expect(first).toEqual(second);
    expect(first?.ledgerFiles).toEqual([{ path: entry, contents: input }]);
    expect(storage).toHaveBeenCalledTimes(1);

    const restored = createVaultProjects(vault(), storage.mock.calls[0][0], storage);
    await expect(restored.listProjects()).resolves.toEqual([first?.project]);
    await expect(restored.loadProject(first!.project.id)).resolves.toEqual(first);
    await expect(createVaultProjects(vault(), null, storage).listProjects()).resolves.toEqual([]);
  });

  it("leaves no project selected when persistence fails and permits retry", async () => {
    const storage = vi.fn(async (_data: unknown) => {});
    storage.mockRejectedValueOnce(new Error("Cannot save plugin data."));
    const source = createVaultProjects(vault(), null, storage);
    await expect(source.addProject?.(entry)).rejects.toThrow("Cannot save plugin data");
    await expect(source.listProjects()).resolves.toEqual([]);
    await source.addProject?.(entry);
    expect(await source.listProjects()).toHaveLength(1);
  });
});
