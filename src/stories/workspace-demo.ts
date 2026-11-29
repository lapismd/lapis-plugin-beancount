import {
  App,
  MemoryAppDatabase,
  MemoryVaultAdapter,
  type PluginManifest,
} from "@lapis-notes/api";
import {
  createApplicationServices,
  demoProject,
} from "@beancount-js/ui/catalog-fixtures";
import { DateTime } from "luxon";
import manifest from "../../manifest.json";
import { BeancountPlugin } from "../lib";
import type { StudioOptions } from "../lib/studio-views";
import {
  createFixtureCredentials,
  createMemoryCredentialHost,
} from "./fixture-credentials";
import { openingLedger, receiptPath, receiptText } from "./ledger-fixture";
import { createFixtureSource, fixtureProject } from "./vault-source";

export const storyApps = new WeakMap<HTMLElement, App>();

export async function bootWorkspace(
  bankSync = false,
  selectLedger = false,
  pluginClass: typeof BeancountPlugin = BeancountPlugin,
) {
  const runtimeManifest: PluginManifest = {
    ...(manifest as PluginManifest),
    requiredCapabilities: bankSync ? ["plugin:secrets"] : [],
  };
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
    pluginSecretsHost: bankSync ? createMemoryCredentialHost(manifest.id) : undefined,
    workspaceShell: { application: { name: "Lapis Notes" } },
    markdownRenderer: async (text, target) => {
      target.textContent = text;
    },
  });
  const source = createFixtureSource(app.vault, project);
  const demo: StudioOptions = {
    source,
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
        plugin: class extends pluginClass {
          constructor(owner: App) {
            super(
              owner,
              runtimeManifest,
              selectLedger ? undefined : demo,
            );
            beancount = this;
          }
          async onload() {
            if (bankSync) {
              const keys = await createFixtureCredentials(this.secrets, project.id);
              demo.source = {
                ...source,
                request: createApplicationServices(source.loadProject, source.saveFile, keys)
                  .request,
              };
            }
            await super.onload();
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
