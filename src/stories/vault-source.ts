import type { App } from "@lapis-notes/api";
import type { BeancountDataSource } from "@beancount-js/ui/controller";
import { fixtureDate, ledgerPath } from "./ledger-fixture";

export const fixtureProject = {
  version: 1,
  id: "beancount-preview",
  name: "Household ledger",
  entryFile: ledgerPath,
  createdAt: fixtureDate,
  updatedAt: fixtureDate,
} as const;

type LedgerVault = Pick<App["vault"], "getFileByPath" | "read" | "process">;

export function createFixtureSource(vault: LedgerVault): BeancountDataSource {
  function ledgerFile(id: string, path = ledgerPath) {
    const file =
      id === fixtureProject.id &&
      path === ledgerPath &&
      vault.getFileByPath(path);
    if (!file) throw new Error("Preview ledger file is unavailable.");
    return file;
  }

  function snapshot(contents: string) {
    return {
      project: fixtureProject,
      ledgerFiles: [{ path: ledgerPath, contents }],
      revisions: [
        { path: ledgerPath, revision: contents, updatedAt: fixtureDate },
      ],
      resources: [],
      issues: [],
      envKeys: [],
    };
  }

  return {
    async listProjects(signal) {
      signal?.throwIfAborted();
      return [fixtureProject];
    },
    async loadProject(id, signal) {
      signal?.throwIfAborted();
      const contents = await vault.read(ledgerFile(id));
      signal?.throwIfAborted();
      return snapshot(contents);
    },
    async saveFile(id, path, contents, expectedRevision, signal) {
      signal?.throwIfAborted();
      // Exact text is a collision-free revision for the single synthetic file.
      const saved = await vault.process(ledgerFile(id, path), (current) => {
        signal?.throwIfAborted();
        if (current !== expectedRevision)
          throw new Error(
            "The ledger changed since you opened it. Your draft is still here.",
          );
        return contents;
      });
      return snapshot(saved);
    },
  };
}
