import { App, MemoryAppDatabase, MemoryVaultAdapter } from "@lapis-notes/api";
import {
  createApplicationServices,
  demoProject,
} from "@beancount-js/ui/catalog-fixtures";
import { DateTime } from "luxon";
import manifest from "../../manifest.json";
import { BeancountPlugin } from "../lib";
import type { StudioOptions } from "../lib/studio-views";
import { openingLedger, receiptPath, receiptText } from "./ledger-fixture";
import { createFixtureSource, fixtureProject } from "./vault-source";

export const storyApps = new WeakMap<HTMLElement, App>();

function createFixtureCredentials(
  app: App,
  vaultId: string,
  projectId: string,
) {
  const prefix = `${manifest.id}-${vaultId.length}-${vaultId}-${projectId.length}-${projectId}-`;
  type Target = { sourceId: string } | { brandfetch: true };
  function secretId(target: Target) {
    if ("brandfetch" in target) return `${prefix}brandfetch`;
    const source = Array.from(new TextEncoder().encode(target.sourceId), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return `${prefix}source-${source}`;
  }

  function referenceFor(target: Target) {
    return `lapis:${secretId(target)}`;
  }

  const initialReferences = {
    bank: referenceFor({ sourceId: "bank" }),
    provider: referenceFor({ sourceId: "provider" }),
    brandfetch: referenceFor({ brandfetch: true }),
  };
  for (const reference of Object.values(initialReferences)) {
    const id = reference.slice("lapis:".length);
    app.secretStorage.setSecret(id, `synthetic-${id}`);
  }
  return {
    initialReferences,
    referenceFor,
    listCredentials(id: string) {
      if (id !== projectId) return [];
      return app.secretStorage
        .listSecrets()
        .filter(
          (id) =>
            id.startsWith(prefix) &&
            id.length > prefix.length &&
            app.secretStorage.getSecret(id)?.trim(),
        )
        .map((id) => ({ value: `lapis:${id}`, label: "Stored key" }));
    },
    storeCredential(id: string, target: Target, secret: string) {
      if (id !== projectId) throw new Error("The project is unavailable.");
      app.secretStorage.setSecret(secretId(target), secret);
      return { value: referenceFor(target), label: "Stored key" };
    },
  };
}

export async function bootWorkspace(bankSync = false, selectLedger = false) {
  const bank = bankSync ? demoProject() : undefined;
  const project = bank?.project ?? fixtureProject;
  const ledger = bank?.ledgerFiles.find(
    ({ path }) => path === project.entryFile,
  );
  const now = project.createdAt;
  const vaultId = "beancount-story";
  const contents = ledger?.contents ?? openingLedger;
  const files = selectLedger
    ? {
        [project.entryFile]:
          contents + `
2026-05-03 document Expenses:Groceries "${receiptPath}"
`,
        [receiptPath]: receiptText,
      }
    : { [project.entryFile]: contents };
  const app = new App({
    version: "0.0.1-story",
    configPath: ".lapis/app.json",
    adapter: new MemoryVaultAdapter(
      files,
      {
        name: "Household",
        vaultId,
        clock: Date.parse(now),
      },
    ),
    appDatabase: new MemoryAppDatabase("beancount-story"),
    workspaceShell: { application: { name: "Lapis Notes" } },
    markdownRenderer: async (text, target) => {
      target.textContent = text;
    },
  });
  const source = createFixtureSource(app.vault, project);
  const demo: StudioOptions = {
    source: bankSync
      ? {
          ...source,
          request: createApplicationServices(
            source.loadProject,
            source.saveFile,
            createFixtureCredentials(app, vaultId, project.id),
          ).request,
        }
      : source,
    clock: () => DateTime.fromISO(now, { zone: "utc" }),
    initialRoute: bankSync ? "/import/editor" : "/dashboard",
  };
  const dispose = async () => {
    try {
      const plugin = app.plugins.plugins.get(manifest.id);
      await plugin?.disable();
    } finally {
      try {
        await app.workspace.disposeWorkspaceHost();
      } finally {
        await app.appDatabase.close();
      }
    }
  };
  try {
    let beancount: BeancountPlugin | undefined;
    app.plugins.registerCorePlugins([
      {
        plugin: class extends BeancountPlugin {
          constructor(owner: App) {
            super(owner, manifest, selectLedger ? undefined : demo);
            beancount = this;
          }
        },
        required: false,
        enabledByDefault: true,
        distribution: "first-party-external",
      },
    ]);
    await app.vault.load();
    await app.configuration.load();
    await app.plugins.loadPlugins({
      communityPlugins: "disabled",
      optionalCorePlugins: "configured",
    });
    await app.workspace.loadLayout();
    if (!beancount) throw new Error("Beancount plugin is unavailable.");
    await beancount.openStudio();
    return { app, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}
