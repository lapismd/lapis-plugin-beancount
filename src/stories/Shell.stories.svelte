<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import { syntaxTree } from "@codemirror/language";
  import { EditorView } from "@codemirror/view";
  import { BEANCOUNT_VIEW_TYPE } from "../lib";
  import { ledgerPath, openingLedger } from "./ledger-fixture";
  import { openLedgerLeaf, storyApps } from "./workspace-demo";
  import WorkspaceDemo from "./WorkspaceDemo.svelte";

  const { Story } = defineMeta({
    title: "Plugins/Beancount/Shell",
    component: WorkspaceDemo,
    tags: ["autodocs", "visual-pending"],
    parameters: {
      docs: {
        description: {
          component:
            "Beancount Studio dashboard and Lapis ledger editor in a real, disposable Lapis workspace.",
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

  async function openEditor(canvasElement: HTMLElement) {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Ledger source" }),
    );
    return waitFor(() => {
      const content = canvasElement.querySelector<HTMLElement>(".cm-content");
      if (!content) throw new Error("Lapis ledger editor did not mount.");
      return content;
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
</script>

<Story
  name="Edit and reopen"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = await canvas.findByRole("heading", {
      name: "Financial dashboard",
    });
    const app = appFor(canvasElement);
    await expect(
      heading.closest('[data-ui-component="lapis-workspace-shell"]'),
    ).not.toBeNull();
    await expect(app.workspace.activeLeaf?.view.getViewType()).toBe(
      BEANCOUNT_VIEW_TYPE,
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
    await userEvent.click(canvas.getByRole("button", { name: "Dashboard" }));
    await expect(summary().getByText("75.00 GBP")).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: "Close Beancount" }),
    );
    await waitFor(() =>
      expect(app.workspace.getLeavesOfType(BEANCOUNT_VIEW_TYPE)).toHaveLength(
        0,
      ),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("heading", { name: "Financial dashboard" }),
      ).toBeNull(),
    );
    await openLedgerLeaf(app);
    await canvas.findByRole("heading", { name: "Financial dashboard" });
    await expect(summary().getByText("75.00 GBP")).toBeVisible();
    const reopened = await openEditor(canvasElement);
    await expect(EditorView.findFromDOM(reopened)?.state.doc.toString()).toBe(
      editedLedger,
    );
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
    const surface = canvas.getByRole("region", { name: "Beancount Studio" });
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
