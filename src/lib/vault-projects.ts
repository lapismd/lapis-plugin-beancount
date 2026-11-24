import type { BeancountDataSource } from "@beancount-js/ui/controller";
import { createVaultLedgerSource } from "./vault-ledger";

type Vault = Parameters<typeof createVaultLedgerSource>[0];
type Project = Parameters<typeof createVaultLedgerSource>[1];

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== "object") return false;
  const project = value as Partial<Project>;
  return (
    project.version === 1 &&
    [project.id, project.name, project.entryFile, project.createdAt, project.updatedAt]
      .every((part) => typeof part === "string" && part.length > 0)
  );
}

export function createVaultProjects(
  vault: Vault,
  stored: unknown,
  save: (data: { version: 1; projects: Project[] }) => Promise<void>,
): BeancountDataSource {
  let projects: Project[] = [];
  if (
    stored &&
    typeof stored === "object" &&
    "version" in stored &&
    stored.version === 1 &&
    "projects" in stored &&
    Array.isArray(stored.projects)
  ) {
    projects = stored.projects
      .filter(isProject)
      .map(({ id, name, entryFile, createdAt, updatedAt }) => ({
        version: 1,
        id,
        name,
        entryFile,
        createdAt,
        updatedAt,
      }));
  }
  let writeTail = Promise.resolve();

  function source(id: string) {
    const project = projects.find((entry) => entry.id === id);
    if (!project) throw new Error("The ledger project is unavailable.");
    return createVaultLedgerSource(vault, project);
  }

  return {
    async listProjects(signal) {
      signal?.throwIfAborted();
      return [...projects];
    },
    loadProject: async (id, signal) => source(id).loadProject(id, signal),
    resourceUrl: (id, path) => source(id).resourceUrl(id, path),
    saveFile: async (id, path, contents, revision, signal) =>
      source(id).saveFile(id, path, contents, revision, signal),
    addProject(path, signal) {
      const select = writeTail.then(async () => {
        signal?.throwIfAborted();
        if (!path) throw new Error("Enter a vault-relative Beancount ledger entry.");
        const existing = projects.find(({ entryFile }) => entryFile === path);
        if (existing) return source(existing.id).loadProject(existing.id, signal);
        const timestamp = new Date().toISOString();
        const project: Project = {
          version: 1,
          id: crypto.randomUUID(),
          name: path.split("/").at(-1)!.replace(/\.[^.]+$/, ""),
          entryFile: path,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        const ledgerSource = createVaultLedgerSource(vault, project);
        const snapshot = await ledgerSource.loadProject(project.id, signal);
        const updated = [...projects, project];
        await save({ version: 1, projects: updated });
        projects = updated;
        return snapshot;
      });
      writeTail = select.then(() => undefined, () => undefined);
      return select;
    },
  };
}
