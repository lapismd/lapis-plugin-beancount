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
import { beanCount } from "@beancount-js/codemirror-lang-beancount";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { mount, unmount } from "svelte";
import manifest from "../../manifest.json";
import { BEANCOUNT_SOURCE_VIEW_TYPE, BEANCOUNT_STUDIO_VIEW_TYPE } from "../lib";
import { fixtureDate, ledgerPath, openingLedger } from "./ledger-fixture";
import StudioLeaf from "./StudioLeaf.svelte";

class StudioView extends View {
  private component?: ReturnType<typeof mount>;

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
    this.component = mount(StudioLeaf, {
      target: this.containerEl,
      props: { leaf: this.leaf },
    });
  }

  async onunload() {
    if (this.component) await unmount(this.component);
    this.component = undefined;
  }
}

class StoryBeancountPlugin extends Plugin {
  constructor(app: App) {
    super(app, manifest);
  }

  onload() {
    this.registerView(
      BEANCOUNT_STUDIO_VIEW_TYPE,
      (leaf: WorkspaceLeaf) => new StudioView(leaf),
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
      );
    }, BEANCOUNT_SOURCE_VIEW_TYPE);
  }
}

export async function openStudioLeaf(app: App) {
  const leaf = app.workspace.getLeaf(false);
  await leaf.setViewState({ type: BEANCOUNT_STUDIO_VIEW_TYPE, active: true });
  return leaf;
}

export const storyApps = new WeakMap<HTMLElement, App>();

export async function bootWorkspace() {
  const app = new App({
    version: "0.0.1-story",
    configPath: ".lapis/app.json",
    adapter: new MemoryVaultAdapter(
      { [ledgerPath]: openingLedger },
      {
        name: "Household",
        vaultId: "beancount-story",
        clock: Date.parse(fixtureDate),
      },
    ),
    appDatabase: new MemoryAppDatabase("beancount-story"),
    workspaceShell: { application: { name: "Lapis Notes" } },
    markdownRenderer: async (text, target) => {
      target.textContent = text;
    },
  });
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
        plugin: StoryBeancountPlugin,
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
    await openStudioLeaf(app);
    return { app, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}
