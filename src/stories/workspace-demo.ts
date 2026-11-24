import {
  App,
  MemoryAppDatabase,
  MemoryVaultAdapter,
  Plugin,
  SourceTextFileView,
  View,
  type WorkspaceLeaf,
} from "@lapis-notes/api";
import { markupEditor } from "@lapis-notes/api/editor";
import { getWorkspaceHostBinding } from "@lapis-notes/api/workspace-host";
import {
  createBeancountController,
  type BeancountController,
  type BeancountDataSource,
} from "@beancount-js/ui/controller";
import {
  createApplicationServices,
  demoProject,
} from "@beancount-js/ui/catalog-fixtures";
import { createLedgerEditorExtensions } from "@beancount-js/ui/embedded";
import { beanCount } from "@beancount-js/codemirror-lang-beancount";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { DateTime } from "luxon";
import { mount, unmount } from "svelte";
import { writable, type Writable } from "svelte/store";
import manifest from "../../manifest.json";
import {
  BEANCOUNT_SIDEBAR_VIEW_TYPE,
  BEANCOUNT_SOURCE_VIEW_TYPE,
  BEANCOUNT_STUDIO_VIEW_TYPE,
} from "../lib";
import { openingLedger } from "./ledger-fixture";
import LedgerSidebar from "./LedgerSidebar.svelte";
import StudioLeaf from "./StudioLeaf.svelte";
import { createFixtureSource, fixtureProject } from "./vault-source";

interface StudioDemo {
  source: BeancountDataSource;
  now: string;
  initialRoute: string;
}

class StudioView extends View {
  private component?: ReturnType<typeof mount>;
  private controller?: BeancountController;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly studio: Writable<BeancountController | undefined>,
    private readonly demo: StudioDemo,
  ) {
    super(leaf);
  }

  getViewType() {
    return BEANCOUNT_STUDIO_VIEW_TYPE;
  }
  getDisplayText() {
    return "Beancount";
  }
  getIcon() {
    return "book-open";
  }
  protected async onOpen() {}
  protected async onClose() {}

  onload() {
    this.containerEl.style.cssText +=
      ";display:flex;width:100%;height:100%;min-height:0;overflow:hidden";
    const controller = createBeancountController({
      source: this.demo.source,
      clock: () => DateTime.fromISO(this.demo.now, { zone: "utc" }),
      initialRoute: this.demo.initialRoute,
    });
    this.controller = controller;
    this.component = mount(StudioLeaf, {
      target: this.containerEl,
      props: { leaf: this.leaf, controller },
    });
    this.studio.set(controller);
    if (this.demo.source.request) {
      void controller
        .initialize()
        .then(() => controller.workspace.refreshReviewLedger())
        .catch(() => undefined);
    }
  }

  async onunload() {
    const { component, controller } = this;
    this.component = undefined;
    this.controller = undefined;
    this.studio.update((current) =>
      current === controller ? undefined : current,
    );
    try {
      if (component) await unmount(component);
    } finally {
      controller?.dispose();
    }
  }
}

class LedgerSidebarView extends View {
  private component?: ReturnType<typeof mount>;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly studio: Writable<BeancountController | undefined>,
  ) {
    super(leaf);
  }

  getViewType() {
    return BEANCOUNT_SIDEBAR_VIEW_TYPE;
  }
  getDisplayText() {
    return "Beancount Ledger";
  }
  getIcon() {
    return "book-open";
  }
  protected async onOpen() {}
  protected async onClose() {}

  onload() {
    this.containerEl.style.cssText +=
      ";height:100%;min-height:0;overflow:hidden";
    this.component = mount(LedgerSidebar, {
      target: this.containerEl,
      props: {
        studio: this.studio,
        openStudio: () => void openStudioLeaf(this.app),
      },
    });
  }

  async onunload() {
    const component = this.component;
    this.component = undefined;
    if (component) await unmount(component);
  }
}

class StoryBeancountPlugin extends Plugin {
  private readonly studio = writable<BeancountController | undefined>();

  constructor(app: App, private readonly demo: StudioDemo) {
    super(app, manifest);
  }

  onload() {
    this.registerView(
      BEANCOUNT_STUDIO_VIEW_TYPE,
      (leaf) => new StudioView(leaf, this.studio, this.demo),
    );
    this.registerSidebarView(
      BEANCOUNT_SIDEBAR_VIEW_TYPE,
      (leaf) => new LedgerSidebarView(leaf, this.studio),
      { side: "left", title: "Beancount Ledger", icon: "book-open" },
    );
    this.registerView(
      BEANCOUNT_SOURCE_VIEW_TYPE,
      (leaf) =>
        new SourceTextFileView(leaf, BEANCOUNT_SOURCE_VIEW_TYPE, "beancount"),
      { kind: "file" },
    );
    this.registerEditorView({
      id: BEANCOUNT_SOURCE_VIEW_TYPE,
      viewType: BEANCOUNT_SOURCE_VIEW_TYPE,
      label: "Beancount source",
      filenamePatterns: ["*.beancount"],
      priority: "exclusive",
    });
    this.registerExtensions(["beancount"], BEANCOUNT_SOURCE_VIEW_TYPE);
    this.registerEditorExtension(() => {
      const language = beanCount();
      const identifiers = HighlightStyle.define(
        [{ tag: tags.variableName, class: "beancount-identifier" }],
        { scope: language.language },
      );
      return markupEditor(
        { app: this.app, language: "beancount" },
        EditorView.contentAttributes.of({ "aria-label": "Beancount source" }),
        language,
        syntaxHighlighting(identifiers),
        createLedgerEditorExtensions(),
      );
    }, BEANCOUNT_SOURCE_VIEW_TYPE);
  }
}

async function openStudioLeaf(app: App) {
  const { workspace } = app;
  const existing = workspace.getLeavesOfType(BEANCOUNT_STUDIO_VIEW_TYPE)[0];
  const active = workspace.activeRootLeaf;
  const leaf =
    existing ??
    (active?.view.getViewType() === "empty"
      ? active
      : workspace.getLeaf("tab"));
  if (!existing) {
    await leaf.setViewState({ type: BEANCOUNT_STUDIO_VIEW_TYPE, active: true });
  }
  workspace.activateLeaf(leaf);
  await workspace.revealLeaf(leaf);
  const { renderer } = getWorkspaceHostBinding(workspace).controller;
  if (renderer.displayMode === "mobile") renderer.mobileNavigation.openEditor();
  return leaf;
}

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

export async function bootWorkspace(bankSync = false) {
  const bank = bankSync ? demoProject() : undefined;
  const project = bank?.project ?? fixtureProject;
  const ledger = bank?.ledgerFiles.find(
    ({ path }) => path === project.entryFile,
  );
  const now = project.createdAt;
  const vaultId = "beancount-story";
  const app = new App({
    version: "0.0.1-story",
    configPath: ".lapis/app.json",
    adapter: new MemoryVaultAdapter(
      { [project.entryFile]: ledger?.contents ?? openingLedger },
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
  const demo: StudioDemo = {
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
    now,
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
    app.plugins.registerCorePlugins([
      {
        plugin: class extends StoryBeancountPlugin {
          constructor(owner: App) {
            super(owner, demo);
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
    const sidebar = app.workspace.ensureSideLeaf(BEANCOUNT_SIDEBAR_VIEW_TYPE);
    await sidebar.setViewState({ type: BEANCOUNT_SIDEBAR_VIEW_TYPE });
    await app.workspace.revealLeaf(sidebar);
    await openStudioLeaf(app);
    return { app, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}
