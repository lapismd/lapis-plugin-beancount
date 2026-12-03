import {
  Plugin,
  SourceTextFileView,
  type App,
  type PluginManifest,
} from "@lapis-notes/api";
import { markupEditor } from "@lapis-notes/api/editor";
import { getWorkspaceHostBinding } from "@lapis-notes/api/workspace-host";
import type { BeancountController } from "@beancount-js/ui/controller";
import { createLedgerEditorExtensions } from "@beancount-js/ui/embedded";
import { beanCount } from "@beancount-js/codemirror-lang-beancount";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import "./beancount-editor.css";
import { writable } from "svelte/store";
import { createVaultProjects } from "./vault-projects";
import {
  LedgerSidebarView,
  StudioView,
  type StudioOptions,
} from "./studio-views";
import {
  BEANCOUNT_SIDEBAR_VIEW_TYPE,
  BEANCOUNT_SOURCE_VIEW_TYPE,
  BEANCOUNT_STUDIO_VIEW_TYPE,
} from "./view-types";

const MANIFEST: PluginManifest = {
  id: "beancount",
  name: "Beancount",
  version: "0.1.0",
  minAppVersion: "0.0.1",
  description: "Beancount Studio for Lapis Notes ledger workspaces",
  author: "Lapis Notes",
  optionalCapabilities: ["plugin:services", "plugin:secrets"],
};

export class BeancountPlugin extends Plugin {
  private readonly studio = writable<BeancountController | undefined>();

  constructor(
    app: App,
    manifest: PluginManifest = MANIFEST,
    private readonly studioOptions?: StudioOptions,
  ) {
    super(app, manifest);
  }

  async onload() {
    const options = this.studioOptions ?? {
      source: createVaultProjects(
        this.app.vault,
        await this.loadData(),
        (data) => this.saveData(data),
      ),
    };
    this.registerView(
      BEANCOUNT_STUDIO_VIEW_TYPE,
      (leaf) => new StudioView(leaf, this.studio, options),
    );
    this.registerSidebarView(
      BEANCOUNT_SIDEBAR_VIEW_TYPE,
      (leaf) => new LedgerSidebarView(leaf, this.studio, () => this.openStudio()),
      { side: "left", title: "Beancount Ledger", icon: "book-open" },
    );
    this.registerView(
      BEANCOUNT_SOURCE_VIEW_TYPE,
      (leaf) => new SourceTextFileView(leaf, BEANCOUNT_SOURCE_VIEW_TYPE, "beancount"),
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
    this.addCommand({
      id: "open",
      name: "Open Beancount Studio",
      callback: () => void this.openStudio(),
    });
    this.addRibbonIcon("book-open", "Open Beancount Studio", () => void this.openStudio());
  }

  async openStudio() {
    const { workspace } = this.app;
    if (!workspace.getLeavesOfType(BEANCOUNT_SIDEBAR_VIEW_TYPE).length) {
      const sidebar = workspace.ensureSideLeaf(BEANCOUNT_SIDEBAR_VIEW_TYPE);
      await sidebar.setViewState({ type: BEANCOUNT_SIDEBAR_VIEW_TYPE });
      await workspace.revealLeaf(sidebar);
    }
    const existing = workspace.getLeavesOfType(BEANCOUNT_STUDIO_VIEW_TYPE)[0];
    const active = workspace.activeRootLeaf;
    const leaf =
      existing ??
      (active?.view.getViewType() === "empty" ? active : workspace.getLeaf("tab"));
    if (!existing) {
      await leaf.setViewState({ type: BEANCOUNT_STUDIO_VIEW_TYPE, active: true });
    }
    workspace.activateLeaf(leaf);
    await workspace.revealLeaf(leaf);
    const { renderer } = getWorkspaceHostBinding(workspace).controller;
    if (renderer.displayMode === "mobile") renderer.mobileNavigation.openEditor();
    return leaf;
  }
}

export default BeancountPlugin;
