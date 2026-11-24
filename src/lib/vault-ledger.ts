import type { App } from "@lapis-notes/api";
import { IncludeDirective, parseDocument } from "@beancount-js/parser";
import type { BeancountDataSource } from "@beancount-js/ui/controller";

type LedgerVault = Pick<App["vault"], "getFileByPath" | "read" | "process">;
type Snapshot = Awaited<ReturnType<BeancountDataSource["loadProject"]>>;

const ledgerExtension = /\.(?:bean|beancount|ledger)$/i;

function resolveLedgerPath(sourcePath: string, reference: string) {
  if (!reference || reference.startsWith("/") || /[\\:\x00-\x1f\x7f]/.test(reference)) {
    return;
  }
  const components = sourcePath.split("/").slice(0, -1);
  for (const part of reference.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!components.length) return;
      components.pop();
      continue;
    }
    if (/^\.(?:lapis|git|jj)$/i.test(part) || /[. ]$/.test(part)) return;
    components.push(part);
  }
  return components.join("/");
}

export function createVaultLedgerSource(
  vault: LedgerVault,
  project: Snapshot["project"],
): BeancountDataSource {
  const { entryFile, id: projectId, updatedAt } = project;
  if (
    resolveLedgerPath("", entryFile) !== entryFile ||
    !ledgerExtension.test(entryFile)
  ) {
    throw new Error("Select a vault-relative Beancount ledger entry.");
  }

  async function loadProject(id: string, signal?: AbortSignal): Promise<Snapshot> {
    signal?.throwIfAborted();
    if (id !== projectId) throw new Error("The ledger project is unavailable.");
    const ledgerFiles: Snapshot["ledgerFiles"] = [];
    const issues: Snapshot["issues"] = [];
    const pending = [{ path: entryFile, sourcePath: undefined as string | undefined, referencedPath: undefined as string | undefined }];
    const visited = new Set([entryFile]);
    for (const { path, sourcePath, referencedPath } of pending) {
      signal?.throwIfAborted();
      let contents: string;
      try {
        const file = vault.getFileByPath(path);
        if (!file) throw new Error("File unavailable.");
        contents = await vault.read(file);
      } catch (error) {
        signal?.throwIfAborted();
        if (!sourcePath) throw error;
        issues.push({
          kind: "missing-include",
          message: `Unable to read ledger include: ${referencedPath}`,
          sourcePath,
          referencedPath,
        });
        continue;
      }
      signal?.throwIfAborted();
      ledgerFiles.push({ path, contents });

      const { directives } = parseDocument(contents, {
        strict: false,
        filename: path,
        bookingMethod: "DEFAULT",
        attributes: { filename: path },
      });
      for (const directive of directives) {
        if (!(directive instanceof IncludeDirective)) continue;
        const reference = directive.value;
        const target = resolveLedgerPath(path, reference);
        if (!target || !ledgerExtension.test(target) || /[*?[\]]/.test(reference)) {
          issues.push({
            kind: target ? "invalid-reference" : "outside-root",
            message: `Unable to resolve ledger include: ${reference}`,
            sourcePath: path,
            referencedPath: reference,
          });
        } else if (!visited.has(target)) {
          visited.add(target);
          pending.push({ path: target, sourcePath: path, referencedPath: reference });
        }
      }
    }
    return {
      project,
      ledgerFiles,
      revisions: ledgerFiles.map(({ path, contents }) => ({
        path,
        revision: contents,
        updatedAt,
      })),
      resources: [],
      issues,
      envKeys: [],
    };
  }

  return {
    async listProjects(signal) {
      signal?.throwIfAborted();
      return [project];
    },
    loadProject,
    async saveFile(id, path, contents, expectedRevision, signal) {
      const snapshot = await loadProject(id, signal);
      const file = snapshot.ledgerFiles.some((source) => source.path === path)
        ? vault.getFileByPath(path)
        : null;
      if (!file) throw new Error("The ledger file is unavailable.");
      await vault.process(file, (current) => {
        signal?.throwIfAborted();
        if (current !== expectedRevision) {
          throw new Error(
            "The ledger changed since you opened it. Your draft is still here.",
          );
        }
        return contents;
      });
      return loadProject(id);
    },
  };
}
