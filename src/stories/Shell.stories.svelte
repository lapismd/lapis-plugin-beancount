<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import { syntaxTree } from "@codemirror/language";
  import { EditorView } from "@codemirror/view";
  import { SourceTextFileView } from "@lapis-notes/api";
  import {
    BEANCOUNT_SOURCE_VIEW_TYPE,
    BEANCOUNT_STUDIO_VIEW_TYPE,
  } from "../lib";
  import { ledgerPath, openingLedger } from "./ledger-fixture";
  import { openStudioLeaf, storyApps } from "./workspace-demo";
  import WorkspaceDemo from "./WorkspaceDemo.svelte";

  const { Story } = defineMeta({
    title: "Plugins/Beancount/Shell",
    component: WorkspaceDemo,
    tags: ["autodocs", "visual-pending"],
    parameters: {
      catalogLayout: "full-viewport",
      docs: {
        description: {
          component:
            "The full Beancount Studio application and a separate Beancount file editor in a disposable Lapis workspace.",
        },
      },
    },
  });

  const editedLedger = openingLedger
    .replace("50 GBP", "75 GBP")
    .replace("-50 GBP", "-75 GBP");
  const conflictingLedger = openingLedger
    .replace("50 GBP", "85 GBP")
    .replace("-50 GBP", "-85 GBP");

  async function openStudioRoute(canvasElement: HTMLElement, name: string) {
    const studio = within(
      within(canvasElement).getByTestId("beancount-application"),
    );
    const navigation = studio.getByRole("navigation", {
      name: "Application navigation",
    });
    // A width change can replace the mobile sidebar with the collapsed desktop rail.
    for (
      let attempt = 0;
      attempt < 2 && !studio.queryByRole("button", { name });
      attempt++
    ) {
      const toggle = within(navigation).queryByRole("button", {
        name: /^(Open|Expand) left sidebar$/,
      });
      if (!toggle) break;
      await userEvent.click(toggle);
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    }
    await userEvent.click(await studio.findByRole("button", { name }));
  }

  async function openEditor(canvasElement: HTMLElement) {
    await openStudioRoute(canvasElement, "Editor");
    return within(canvasElement).findByRole("textbox", {
      name: "Beancount source",
    });
  }

  function appFor(canvasElement: HTMLElement) {
    const root = canvasElement.querySelector<HTMLElement>(
      "[data-beancount-story]",
    );
    const app = root && storyApps.get(root);
    if (!app) throw new Error("Lapis workspace did not start.");
    return app;
  }

  async function expectFullViewport(canvasElement: HTMLElement) {
    const { body, defaultView } = canvasElement.ownerDocument;
    await expect(body).toHaveAttribute("data-ui-catalog-full-viewport");
    const root = canvasElement.closest("#storybook-root");
    if (!root || !body.classList.contains("sb-main-fullscreen")) return;
    const workspace = canvasElement.querySelector(
      '[data-ui-component="lapis-workspace-shell"]',
    );
    if (!workspace || !defaultView)
      throw new Error("Lapis shell did not mount.");
    const { x, y, width, height } = workspace.getBoundingClientRect();
    await expect(x).toBe(0);
    await expect(y).toBe(0);
    await expect(width).toBeCloseTo(defaultView.innerWidth, 0);
    await expect(height).toBeCloseTo(defaultView.innerHeight, 0);
  }
</script>

<Story
  name="Edit and reopen"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = await canvas.findByRole("heading", {
      name: "Financial dashboard",
    });
    const app = appFor(canvasElement);
    await expectFullViewport(canvasElement);
    await expect(
      heading.closest('[data-ui-component="lapis-workspace-shell"]'),
    ).not.toBeNull();
    await expect(app.workspace.activeLeaf?.view.getViewType()).toBe(
      BEANCOUNT_STUDIO_VIEW_TYPE,
    );
    const summary = () =>
      within(canvas.getByRole("region", { name: "Period summary" }));
    await expect(summary().getByText("50.00 GBP")).toBeVisible();

    const editorContent = await openEditor(canvasElement);
    const cm = EditorView.findFromDOM(editorContent);
    await expect(cm).toBeTruthy();
    await expect(syntaxTree(cm!.state).toString()).toContain("Transaction");
    await userEvent.click(editorContent);
    const modifier = navigator.platform.includes("Mac") ? "Meta" : "Control";
    await userEvent.keyboard(`{${modifier}>}a{/${modifier}}`);
    await userEvent.paste(editedLedger);
    const save = canvas.getByRole("button", { name: "Save ledger" });
    save.focus();
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByText("Ledger saved.")).toBeVisible();
    const file = app.vault.getFileByPath(ledgerPath)!;
    await expect(await app.vault.read(file)).toBe(editedLedger);
    await openStudioRoute(canvasElement, "Dashboard");
    await expect(summary().getByText("75.00 GBP")).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: "Close Beancount" }),
    );
    await waitFor(() =>
      expect(
        app.workspace.getLeavesOfType(BEANCOUNT_STUDIO_VIEW_TYPE),
      ).toHaveLength(0),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("heading", { name: "Financial dashboard" }),
      ).toBeNull(),
    );
    await openStudioLeaf(app);
    await canvas.findByRole("heading", { name: "Financial dashboard" });
    await expect(summary().getByText("75.00 GBP")).toBeVisible();
    const reopened = await openEditor(canvasElement);
    await expect(EditorView.findFromDOM(reopened)?.state.doc.toString()).toBe(
      editedLedger,
    );
    await openStudioRoute(canvasElement, "Dashboard");
    await expect(summary().getByText("75.00 GBP")).toBeVisible();
  }}
/>

<Story
  name="Revision conflict"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { name: "Financial dashboard" });
    const app = appFor(canvasElement);
    const file = app.vault.getFileByPath(ledgerPath)!;
    await expect(await app.vault.read(file)).toBe(openingLedger);
    const editorContent = await openEditor(canvasElement);
    const cm = EditorView.findFromDOM(editorContent)!;
    cm.dispatch({
      changes: { from: 0, to: cm.state.doc.length, insert: editedLedger },
    });
    await app.vault.modify(file, conflictingLedger);
    await userEvent.click(canvas.getByRole("button", { name: "Save ledger" }));
    await expect(
      await canvas.findByText(/The ledger changed since you opened it/),
    ).toBeVisible();
    await expect(cm.state.doc.toString()).toBe(editedLedger);
    await expect(await app.vault.read(file)).toBe(conflictingLedger);
    await openStudioRoute(canvasElement, "Dashboard");
    await expect(
      await canvas.findByRole("heading", {
        name: "Financial dashboard",
      }),
    ).toBeVisible();
  }}
/>

<Story
  name="Open a Beancount file"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { name: "Financial dashboard" });
    const app = appFor(canvasElement);
    const studio = app.workspace.activeLeaf!;
    await openStudioRoute(canvasElement, "Journal");
    const journal = await canvas.findByRole("region", { name: "Journal" });
    await expect(
      within(journal).getByRole("button", { name: "Open Groceries" }),
    ).toBeVisible();
    await openStudioRoute(canvasElement, "Project settings");
    await openStudioRoute(canvasElement, "Accounts");
    await expect(
      await canvas.findByRole("region", { name: "Linked Accounts" }),
    ).toBeVisible();

    const file = app.vault.getFileByPath(ledgerPath)!;
    await app.openFile(file);
    const fileView = app.workspace.activeLeaf?.view;
    if (!(fileView instanceof SourceTextFileView))
      throw new Error("Lapis did not open the registered source file view.");
    await expect(fileView.getViewType()).toBe(BEANCOUNT_SOURCE_VIEW_TYPE);
    await expect(studio.view.getViewType()).toBe(BEANCOUNT_STUDIO_VIEW_TYPE);
    await expect(
      app.workspace.getLeavesOfType(BEANCOUNT_STUDIO_VIEW_TYPE),
    ).toContain(studio);
    const editor = await canvas.findByRole("textbox", {
      name: "Beancount source",
    });
    const cm = EditorView.findFromDOM(editor);
    if (!cm)
      throw new Error(
        "The file editor does not share the host CodeMirror runtime.",
      );
    await expect(cm.state.doc.toString()).toBe(openingLedger);
    await expect(syntaxTree(cm.state).toString()).toContain("Transaction");
    await userEvent.click(editor);
    const modifier = navigator.platform.includes("Mac") ? "Meta" : "Control";
    await userEvent.keyboard(`{${modifier}>}a{/${modifier}}`);
    await userEvent.paste(editedLedger);
    await expect(fileView.getViewData()).toBe(editedLedger);
    await fileView.save();
    await expect(await app.vault.read(file)).toBe(editedLedger);
  }}
/>

<Story
  name="Compact dark workspace"
  args={{ displayMode: "mobile" }}
  globals={{
    theme: "lapis",
    colorMode: "dark",
    viewport: { value: "compact" },
  }}
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = await canvas.findByRole("heading", {
      name: "Financial dashboard",
    });
    await expect(heading).toBeVisible();
    await expectFullViewport(canvasElement);
    const surface = canvas.getByTestId("beancount-application");
    await expect(
      canvasElement.ownerDocument.documentElement.classList.contains("dark"),
    ).toBe(true);
    await expect(
      canvasElement.ownerDocument.defaultView!.innerWidth,
    ).toBeLessThan(500);
    await expect(surface.scrollWidth).toBeLessThanOrEqual(
      surface.clientWidth + 1,
    );
    await expect(await openEditor(canvasElement)).toBeVisible();
  }}
/>
