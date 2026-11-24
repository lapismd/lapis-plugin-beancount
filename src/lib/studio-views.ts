import { View, type WorkspaceLeaf } from "@lapis-notes/api";
import {
  createBeancountController,
  type BeancountController,
  type BeancountDataSource,
} from "@beancount-js/ui/controller";
import type { DateTime } from "luxon";
import { mount, unmount } from "svelte";
import type { Writable } from "svelte/store";
import {
  BEANCOUNT_SIDEBAR_VIEW_TYPE,
  BEANCOUNT_STUDIO_VIEW_TYPE,
} from "./view-types";
import LedgerSidebar from "./LedgerSidebar.svelte";
import StudioLeaf from "./StudioLeaf.svelte";

export interface StudioOptions {
  source: BeancountDataSource;
  clock?: () => DateTime;
  initialRoute?: string;
}

export class StudioView extends View {
  private component?: ReturnType<typeof mount>;
  private controller?: BeancountController;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly studio: Writable<BeancountController | undefined>,
    private readonly options: StudioOptions,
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
      source: this.options.source,
      clock: this.options.clock,
      initialRoute: this.options.initialRoute,
    });
    this.controller = controller;
    this.component = mount(StudioLeaf, {
      target: this.containerEl,
      props: { leaf: this.leaf, controller },
    });
    this.studio.set(controller);
    void controller
      .initialize()
      .then(() => {
        if (controller.state.canAddProject && !controller.state.projects.length) {
          controller.actions.sidebar.setMode("projects");
        }
        if (this.options.source.request) {
          return controller.workspace.refreshReviewLedger();
        }
      })
      .catch(() => undefined);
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

export class LedgerSidebarView extends View {
  private component?: ReturnType<typeof mount>;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly studio: Writable<BeancountController | undefined>,
    private readonly openStudio: () => Promise<unknown>,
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
        openStudio: () => void this.openStudio(),
      },
    });
  }

  async onunload() {
    const component = this.component;
    this.component = undefined;
    if (component) await unmount(component);
  }
}

