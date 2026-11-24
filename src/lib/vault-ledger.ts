import type { App } from "@lapis-notes/api";
import { DocumentDirective, IncludeDirective, parseDocument } from "@beancount-js/parser";
import type { BeancountDataSource } from "@beancount-js/ui/controller";

type LedgerVault = Pick<App["vault"], "getFileByPath" | "read" | "readBinary" | "process">;
type VaultLedgerSource = BeancountDataSource & Required<Pick<BeancountDataSource, "resourceUrl">>;
type Snapshot = Awaited<ReturnType<BeancountDataSource["loadProject"]>>;

const documentTypes: Readonly<Record<string, string>> = {
  csv: "text/csv",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  json: "application/json",
  md: "text/markdown",
  pdf: "application/pdf",
  png: "image/png",
  svg: "image/svg+xml",
  txt: "text/plain",
  webp: "image/webp",
  yaml: "application/yaml",
  yml: "application/yaml",
};

const ledgerExtension = /\.(?:bean|beancount|ledger)$/i;

export function resolveVaultPath(sourcePath: string, reference: string) {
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
): VaultLedgerSource {
  const { entryFile, id: projectId, updatedAt } = project;
  if (
    resolveVaultPath("", entryFile) !== entryFile ||
    !ledgerExtension.test(entryFile)
  ) {
    throw new Error("Select a vault-relative Beancount ledger entry.");
  }

  async function loadProject(id: string, signal?: AbortSignal): Promise<Snapshot> {
    signal?.throwIfAborted();
    if (id !== projectId) throw new Error("The ledger project is unavailable.");
    const ledgerFiles: Snapshot["ledgerFiles"] = [];
    const issues: Snapshot["issues"] = [];
    const resources = new Map<string, Snapshot["resources"][number]>();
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
        if (directive instanceof DocumentDirective) {
          const reference = directive.path;
          const target = resolveVaultPath(path, reference);
          const visiblePath = target && !target.split("/").some((part) => part.startsWith("."));
          const file = visiblePath && vault.getFileByPath(target);
          if (!target || !file) {
            issues.push({
              kind: visiblePath ? "missing-resource" : "outside-root",
              message: `Unable to load ledger document: ${reference}`,
              sourcePath: path,
              referencedPath: reference,
            });
          } else {
            resources.set(target, {
              path: target,
              mimeType: documentTypes[file.extension.toLowerCase()] ?? "application/octet-stream",
              size: file.stat.size,
              updatedAt: new Date(file.stat.mtime).toISOString(),
            });
          }
          continue;
        }
        if (!(directive instanceof IncludeDirective)) continue;
        const reference = directive.value;
        const target = resolveVaultPath(path, reference);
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
      resources: [...resources.values()],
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
    async resourceUrl(id, path) {
      const snapshot = await loadProject(id);
      const resource = snapshot.resources.find((item) => item.path === path);
      const file = resource && vault.getFileByPath(resource.path);
      if (!resource || !file) throw new Error("The ledger document is unavailable.");
      const mimeType = resource.mimeType;
      const bytes = await vault.readBinary(file);
      const url = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
      const text = mimeType.startsWith("text/") ||
        mimeType === "application/json" ||
        mimeType === "application/yaml"
        ? new TextDecoder().decode(bytes)
        : undefined;
      return {
        url,
        mimeType,
        text,
        revoke: () => URL.revokeObjectURL(url),
      };
    },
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
