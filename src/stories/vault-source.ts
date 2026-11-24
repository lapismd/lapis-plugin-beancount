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

type FixtureProject = Awaited<
  ReturnType<BeancountDataSource["loadProject"]>
>["project"];

export function createFixtureSource(
  vault: LedgerVault,
  project: FixtureProject = fixtureProject,
): BeancountDataSource {
  const { entryFile, id: projectId, updatedAt } = project;

  function ledgerFile(id: string, path = entryFile) {
    const file =
      id === projectId && path === entryFile && vault.getFileByPath(path);
    if (!file) throw new Error("Preview ledger file is unavailable.");
    return file;
  }

  function snapshot(contents: string) {
    return {
      project,
      ledgerFiles: [{ path: entryFile, contents }],
      revisions: [{ path: entryFile, revision: contents, updatedAt }],
      resources: [],
      issues: [],
      envKeys: [],
    };
  }

  return {
    async listProjects(signal) {
      signal?.throwIfAborted();
      return [project];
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
