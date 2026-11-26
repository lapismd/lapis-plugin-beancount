<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import { syntaxTree } from "@codemirror/language";
  import { EditorView } from "@codemirror/view";
  import { SourceTextFileView } from "@lapis-notes/api";
  import { getWorkspaceHostBinding } from "@lapis-notes/api/workspace-host";
  import {
    BEANCOUNT_SIDEBAR_VIEW_TYPE,
    BEANCOUNT_SOURCE_VIEW_TYPE,
    BEANCOUNT_STUDIO_VIEW_TYPE,
  } from "../lib";
  import { demoProject } from "@beancount-js/ui/catalog-fixtures";
  import { fixtureCredentialName, fixtureCredentialTargets } from "./fixture-credentials";
  import { ledgerPath, openingLedger, receiptPath, receiptText } from "./ledger-fixture";
  import { storyApps } from "./workspace-demo";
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

  function expectKeyActionsFit(field: HTMLElement, ...controls: Element[]) {
    const fieldBounds = field.getBoundingClientRect();
    const fieldStyle = getComputedStyle(field);
    const top = fieldBounds.top + parseFloat(fieldStyle.borderTopWidth);
    const bottom = fieldBounds.bottom - parseFloat(fieldStyle.borderBottomWidth);
    const right = fieldBounds.right - parseFloat(fieldStyle.borderRightWidth);
    for (const control of controls) {
      const bounds = control.getBoundingClientRect();
      expect(bounds.top).toBeCloseTo(top, 0);
      expect(bounds.bottom).toBeCloseTo(bottom, 0);
    }
    expect(controls.at(-1)!.getBoundingClientRect().right).toBeCloseTo(right, 0);
    const leading = getComputedStyle(controls[0]!);
    expect(leading.borderTopLeftRadius).toBe("0px");
    expect(leading.borderBottomLeftRadius).toBe("0px");
  }

  async function expectSidebarGear(button: HTMLElement) {
    const target = button.getBoundingClientRect();
    const icon = button.querySelector("svg")!.getBoundingClientRect();
    expect(icon.x + icon.width / 2).toBeCloseTo(target.x + target.width / 2, 0);
    expect(icon.y + icon.height / 2).toBeCloseTo(target.y + target.height / 2, 0);
    if (import.meta.env.MODE === "test") {
      const { page } = await import("vitest/browser");
      const resting = getComputedStyle(button).backgroundColor;
      await page.elementLocator(button).hover();
      await waitFor(() =>
        expect(getComputedStyle(button).backgroundColor).not.toBe(resting),
      );
      await page.elementLocator(button).unhover();
    }
  }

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
    const studio = within(
      within(canvasElement).getByTestId("beancount-application"),
    );
    const editor = await studio.findByRole("textbox", {
      name: "Beancount source",
    });
    const history = within(
      studio.getByRole("navigation", { name: "Application navigation" }),
    );
    await expect(history.getByText(ledgerPath)).toBeVisible();
    const save = await studio.findByRole("button", { name: "Save ledger" });
    await expect(
      save.closest('header[aria-label="Page toolbar"]'),
    ).not.toBeNull();
    const toolbar = within(
      save.closest<HTMLElement>('header[aria-label="Page toolbar"]')!,
    );
    const format = toolbar.getByRole("button", { name: "Format ledger" });
    const goToLine = toolbar.getByRole("button", { name: "Go to line" });
    for (const button of [format, goToLine, save]) {
      await expect(button.textContent?.trim()).toBe("");
    }
    expect(
      format.compareDocumentPosition(goToLine) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      goToLine.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const body = within(
      studio.getByRole("region", { name: "Ledger source editor" }),
    );
    await expect(body.queryByText(ledgerPath)).toBeNull();
    await expect(
      body.queryByRole("button", { name: "Save ledger" }),
    ).toBeNull();
    return editor;
  }

  async function expectLapisMono(view: EditorView) {
    const [font] = await view.dom.ownerDocument.fonts.load('14px "Source Code Pro Variable"');
    expect(font?.status).toBe("loaded");
    expect(getComputedStyle(view.contentDOM).fontFamily).toMatch(/^"Source Code Pro Variable"/);
    const lineNumbers = view.dom.querySelector(".cm-lineNumbers")!;
    expect(getComputedStyle(lineNumbers).fontFamily).toBe(
      getComputedStyle(view.contentDOM).fontFamily,
    );
  }

  async function useAccountPicker(editor: HTMLElement, view: EditorView) {
    await expectLapisMono(view);
    const source = view.state.doc.toString();
    const account = "Expenses:Groceries";
    const from = source.lastIndexOf(account);
    const editorDom = within(view.dom);
    await waitFor(() =>
      expect(view.dom.querySelector(".cm-beancount-ruler")).toBeVisible(),
    );
    const picker = (
      await editorDom.findAllByRole("button", {
        name: /^Edit account: Expenses:Groceries/,
      })
    ).at(-1)!;
    await expect(view.state.selection.main.head).toBeLessThan(from);
    await expect(
      picker
        .closest("[data-inline-account]")
        ?.querySelector(".cm-inline-account__pencil svg.lucide-square-pen"),
    ).toBeVisible();
    picker.scrollIntoView({ block: "nearest", inline: "nearest" });
    await waitFor(() => {
      const { x, y, width, height } = picker.getBoundingClientRect();
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
      for (const offset of [2, width / 2, width - 2]) {
        expect(
          picker.contains(
            editor.ownerDocument.elementFromPoint(x + offset, y + height / 2),
          ),
        ).toBe(true);
      }
    });
    if (import.meta.env.MODE === "test") {
      const { page } = await import("vitest/browser");
      await page.elementLocator(picker).click();
    } else await userEvent.click(picker);
    const menu = within(editor.ownerDocument.body);
    const option = await menu.findByRole("option", {
      name: /^Assets:Current$/,
    });
    await waitFor(() => {
      const { x, y, width, height } = option.getBoundingClientRect();
      expect(
        option.contains(
          editor.ownerDocument.elementFromPoint(x + width / 2, y + height / 2),
        ),
      ).toBe(true);
    });
    await userEvent.click(option);
    await expect(view.state.doc.toString()).toBe(
      source.slice(0, from) +
        "Assets:Current" +
        source.slice(from + account.length),
    );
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
    const ledgerSidebar = await canvas.findByRole("region", {
      name: "Beancount ledger",
    });
    expect(ledgerSidebar.querySelector("header")).toBeNull();
    const sidebar = within(ledgerSidebar);
    const modes = sidebar.getByRole("group", { name: "Sidebar modes" });
    const settings = sidebar.getByRole("button", { name: "Project settings" });
    expect(modes.nextElementSibling).toBe(settings);
    await expectSidebarGear(settings);
    await expect(
      ledgerSidebar.closest('[data-app-shell-sidebar="left"]'),
    ).not.toBeNull();
    await expect(
      app.workspace.getLeavesOfType(BEANCOUNT_SIDEBAR_VIEW_TYPE),
    ).toHaveLength(1);
    await expect(
      heading.closest('[data-ui-component="lapis-workspace-shell"]'),
    ).not.toBeNull();
    await expect(app.workspace.activeLeaf?.view.getViewType()).toBe(
      BEANCOUNT_STUDIO_VIEW_TYPE,
    );
    const summary = () =>
      within(canvas.getByRole("region", { name: "Period summary" }));
    await expect(summary().getByText("50.00 GBP")).toBeVisible();
    await userEvent.click(
      within(ledgerSidebar).getByRole("button", { name: "Journal" }),
    );
    await expect(
      await canvas.findByRole("region", { name: "Journal" }),
    ).toBeVisible();
    await userEvent.click(
      within(ledgerSidebar).getByRole("button", { name: "Dashboard" }),
    );
    await expect(summary().getByText("50.00 GBP")).toBeVisible();

    const editorContent = await openEditor(canvasElement);
    const cm = EditorView.findFromDOM(editorContent);
    await expect(cm).toBeTruthy();
    await expect(syntaxTree(cm!.state).toString()).toContain("Transaction");
    await userEvent.click(canvas.getByRole("button", { name: "Go to line" }));
    const line = await canvas.findByPlaceholderText("Go to line");
    await userEvent.type(line, "8{Enter}");
    expect(cm!.state.doc.lineAt(cm!.state.selection.main.head).number).toBe(8);
    const unformatted = cm!.state.doc
      .toString()
      .replace("Expenses:Groceries  50 GBP", "Expenses:Groceries 50 GBP");
    cm!.dispatch({
      changes: { from: 0, to: cm!.state.doc.length, insert: unformatted },
      selection: { anchor: 0 },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Format ledger" }));
    expect(cm!.state.doc.toString()).not.toBe(unformatted);
    await useAccountPicker(editorContent, cm!);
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
    await userEvent.click(
      await canvas.findByText("Open Beancount Studio", { selector: "button" }),
    );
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
    await app.vault.modify(file, conflictingLedger);
    await waitFor(() => expect(cm.state.doc.toString()).toBe(conflictingLedger));
    await app.vault.modify(file, openingLedger);
    await waitFor(() => expect(cm.state.doc.toString()).toBe(openingLedger));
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
    await useAccountPicker(editor, cm);
    await userEvent.click(editor);
    const modifier = navigator.platform.includes("Mac") ? "Meta" : "Control";
    await userEvent.keyboard(`{${modifier}>}a{/${modifier}}`);
    await userEvent.paste(editedLedger);
    await expect(fileView.getViewData()).toBe(editedLedger);
    await fileView.save();
    await expect(await app.vault.read(file)).toBe(editedLedger);
    const sidebar = within(
      await canvas.findByRole("region", { name: "Beancount ledger" }),
    );
    await userEvent.click(
      sidebar.getByRole("button", { name: "Back to ledger navigation" }),
    );
    await userEvent.click(sidebar.getByRole("button", { name: "Dashboard" }));
    await expect(
      await canvas.findByRole("heading", { name: "Financial dashboard" }),
    ).toBeVisible();
    await expect(
      app.workspace.getLeavesOfType(BEANCOUNT_SOURCE_VIEW_TYPE),
    ).toHaveLength(1);
    await app.openFile(file);
    await expect(
      await canvas.findByRole("textbox", {
        name: "Beancount source",
      }),
    ).toBeVisible();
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
    const { mobileNavigation } = getWorkspaceHostBinding(
      appFor(canvasElement).workspace,
    ).controller.renderer;
    mobileNavigation.openSidebar("left");
    const sidebar = within(
      await canvas.findByRole("region", { name: "Beancount ledger" }),
    );
    await userEvent.click(sidebar.getByRole("button", { name: "Journal" }));
    await waitFor(() => expect(mobileNavigation.reveal).toBe("center"));
    await expect(
      await canvas.findByRole("region", { name: "Journal" }),
    ).toBeVisible();
    const nav = within(surface).getByRole("navigation", {
      name: "Application navigation",
    });
    await userEvent.click(
      within(nav).getByRole("button", { name: "Open left sidebar" }),
    );
    const lane = surface.querySelector<HTMLElement>(
      '[data-ui-part="mobile-lane"][data-side="left"]',
    )!;
    expect(lane.querySelector("[data-project-banner]")).toBeNull();
    const modes = await within(lane).findByRole("group", {
      name: "Sidebar modes",
    });
    expect(within(modes).getAllByRole("radio")).toHaveLength(3);
    expect(modes.nextElementSibling).toBe(
      within(lane).getByRole("button", { name: "Project settings" }),
    );
    expect(getComputedStyle(lane).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await expect(await openEditor(canvasElement)).toBeVisible();
  }}
/>

<Story
  name="Bank Sync with fixture data"
  args={{ bankSync: true }}
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sources = await canvas.findByRole("region", { name: "Sources" });
    const ledgerSidebar = canvas.getByRole("region", {
      name: "Beancount ledger",
    });
    const sidebar = within(ledgerSidebar);
    const back = sidebar.getByRole("button", {
      name: "Back to ledger navigation",
    });
    const settings = sidebar.getByRole("button", { name: "Project settings" });
    expect(ledgerSidebar.querySelector("header")).toBeNull();
    expect(back.nextElementSibling).toBe(settings);
    expect(settings.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      back.getBoundingClientRect().right,
    );
    await expectSidebarGear(settings);
    for (const name of ["Monzo Bank", "Starling Bank"]) {
      const heading = await within(sources).findByRole("heading", { name });
      const logo = heading.closest("article")!.querySelector("img")!;
      await waitFor(() => expect(logo.naturalWidth).toBeGreaterThan(0));
    }
    const bank = await within(sources).findByRole("button", {
      name: "Example bank",
    });
    await userEvent.click(bank);
    const app = appFor(canvasElement);
    const secrets = app.plugins.plugins.get("beancount")!.secrets;
    const projectId = demoProject().project.id;
    const bankSlot = fixtureCredentialName(projectId, fixtureCredentialTargets.bank);
    const slots = Object.values(fixtureCredentialTargets).map((target) =>
      fixtureCredentialName(projectId, target),
    );
    const readFixtureKeys = () => Promise.all(slots.map((slot) => secrets.get(slot)));
    const portal = within(canvasElement.ownerDocument.body);
    expect(within(sources).queryByRole("combobox", { name: "API Key for Example bank" })).toBeNull();
    const keyField = within(sources).getByRole("group", {
      name: "API Key for Example bank",
    });
    const endpoint = within(sources).getByRole("textbox", {
      name: "Endpoint for Example bank",
    });
    expect(keyField.getBoundingClientRect().width).toBeCloseTo(
      endpoint.getBoundingClientRect().width,
      0,
    );
    const mask = keyField.querySelector("[data-key-mask]")!;
    await expect(mask).toBeVisible();
    await expect(mask).toHaveTextContent("••••••••");
    await expect(mask).toHaveAttribute("aria-hidden", "true");
    const updateKey = within(keyField).getByRole("button", {
      name: "Update key (API Key for Example bank)",
    });
    await expect(updateKey.querySelector("svg.lucide-square-pen")).toBeVisible();
    await expect(updateKey).toHaveAttribute("data-variant", "secondary");
    expectKeyActionsFit(keyField, updateKey);
    expect(mask.getBoundingClientRect().right).toBeLessThanOrEqual(
      updateKey.getBoundingClientRect().left,
    );
    const previousValues = await readFixtureKeys();
    const credentials = within(keyField);
    await userEvent.click(updateKey);
    let keyValue = await credentials.findByLabelText("Key value");
    await expect(keyValue).toHaveAttribute("type", "password");
    await expect(keyValue).toHaveValue("");
    await expect(keyValue).toHaveFocus();
    expect(keyField.querySelector("[data-key-mask]")).toBeNull();
    const actionGroup = credentials.getByRole("group", {
      name: "Key edit actions",
    });
    const actions = within(actionGroup);
    const showKey = actions.getByRole("button", { name: "Show key value" });
    const saveKey = actions.getByRole("button", { name: "Save" });
    const cancelKey = actions.getByRole("button", { name: "Cancel key edit" });
    const separators = actionGroup.querySelectorAll(
      '[data-slot="button-group-separator"]',
    );
    expect(separators).toHaveLength(2);
    expect(showKey.nextElementSibling).toBe(separators[0]);
    expect(saveKey.nextElementSibling).toBe(separators[1]);
    expectKeyActionsFit(keyField, showKey, ...separators, saveKey, cancelKey);
    for (const button of [showKey, saveKey, cancelKey]) {
      const style = getComputedStyle(button);
      expect(style.borderTopWidth).toBe("0px");
      expect(style.borderBottomWidth).toBe("0px");
    }
    for (const separator of separators) {
      expect(separator.getBoundingClientRect().width).toBeGreaterThan(0);
    }
    await expect(showKey.querySelector("svg")).toBeVisible();
    await expect(saveKey.querySelector("svg")).toBeVisible();
    await expect(cancelKey.querySelector("svg")).toBeVisible();
    expect(keyValue.getBoundingClientRect().right).toBeLessThanOrEqual(
      saveKey.getBoundingClientRect().left,
    );
    expect(keyField.getBoundingClientRect().width).toBeCloseTo(
      endpoint.getBoundingClientRect().width,
      0,
    );
    await userEvent.type(keyValue, "discarded-test-key");
    await userEvent.click(showKey);
    await expect(keyValue).toHaveAttribute("type", "text");
    await expect(keyValue).toHaveValue("discarded-test-key");
    const hideKey = actions.getByRole("button", { name: "Hide key value" });
    await userEvent.click(hideKey);
    await expect(keyValue).toHaveAttribute("type", "password");
    await userEvent.click(showKey);
    await userEvent.click(cancelKey);
    const editAgain = await credentials.findByRole("button", {
      name: "Update key (API Key for Example bank)",
    });
    await expect(editAgain).toHaveFocus();
    await expect(keyField.querySelector("[data-key-mask]")).toHaveTextContent("••••••••");
    expect(await readFixtureKeys()).toEqual(previousValues);
    await userEvent.click(editAgain);
    keyValue = await credentials.findByLabelText("Key value");
    await expect(keyValue).toHaveValue("");
    await expect(keyValue).toHaveAttribute("type", "password");
    const fixtureKey = "synthetic-rotated-bank-key";
    await userEvent.type(keyValue, fixtureKey);
    await userEvent.click(credentials.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(keyField.querySelector("[data-key-mask]")).toHaveTextContent("••••••••");
    });
    expect(await readFixtureKeys()).toEqual(
      previousValues.map((value, index) => slots[index] === bankSlot ? fixtureKey : value),
    );
    const update = within(sources).getByRole("button", { name: "Update connection" });
    await waitFor(() => expect(getComputedStyle(update).pointerEvents).not.toBe("none"));
    await userEvent.click(update);
    await expect(await within(sources).findByText("Saved.")).toBeVisible();
    const sync = await canvas.findByRole("button", {
      name: "Sync all connections",
    });
    await waitFor(() => expect(sync).toBeEnabled());
    await expect(sync).toHaveAttribute("data-variant", "ghost");
    expect(sync.textContent?.trim()).toBe("");
    await userEvent.click(sync);
    await expect(
      await within(sources).findByText("All configured connections synced."),
    ).toBeVisible();
    await userEvent.click(sidebar.getByRole("button", { name: "History" }));
    const history = await canvas.findByRole("region", {
      name: "Import History",
    });
    await expect(
      await within(history).findByLabelText("Source: Example bank"),
    ).toBeVisible();
    const review = await sidebar.findByRole("button", { name: /^Review \d+$/ });
    if (import.meta.env.MODE === "test") {
      const { page } = await import("vitest/browser");
      const row = review.parentElement!;
      const disclosure = within(row).getByRole("button", {
        name: /^(Collapse|Expand) review navigation$/,
      });
      const resting = getComputedStyle(row).backgroundColor;
      for (const button of [disclosure, review]) {
        await page.elementLocator(button).hover();
        await waitFor(() =>
          expect(getComputedStyle(row).backgroundColor).not.toBe(resting),
        );
        await page.elementLocator(button).unhover();
        await waitFor(() =>
          expect(getComputedStyle(row).backgroundColor).toBe(resting),
        );
      }
    }
    await userEvent.click(review);
    const accept = await canvas.findByRole("button", {
      name: "Accept 1 ready transaction",
    });
    const transactionBody = await waitFor(() => {
      const body = canvasElement.querySelector(
        '[data-ingestion-review] [id^="ingestion-summary-"]',
      );
      expect(body).toBeVisible();
      return body!;
    });
    const shellMain = transactionBody.closest(".ui-minimal-app-shell__main")!;
    expect(getComputedStyle(transactionBody).backgroundColor).toBe(
      getComputedStyle(shellMain).backgroundColor,
    );
    await userEvent.click(accept);
    await expect(
      await canvas.findByText("Accepted 1 transaction."),
    ).toBeVisible();
    const ledger = app.vault.getFileByPath("main.beancount")!;
    expect(await app.vault.read(ledger)).toContain(
      'import_id: "fixture-coffee"',
    );
    await userEvent.click(sidebar.getByRole("button", { name: "Brand match" }));
    const brand = await canvas.findByRole("region", { name: "Brand Match" });
    await expect(
      await within(brand).findByRole("button", {
        name: "Update key (Brandfetch Logo API client ID)",
      }),
    ).toBeVisible();

    await userEvent.click(
      sidebar.getAllByRole("button", { name: "Merchants" }).at(-1)!,
    );
    const merchants = within(
      await canvas.findByRole("region", { name: "Manage Merchants" }),
    );
    const pageSize = await merchants.findByRole("combobox", {
      name: "Records per page",
    });
    await userEvent.click(pageSize);
    await userEvent.click(await portal.findByRole("option", { name: "50" }));
    await expect(pageSize).toHaveTextContent("50");

    const rules = sidebar.getByRole("button", { name: "Rules" });
    await waitFor(() =>
      expect(getComputedStyle(rules).pointerEvents).not.toBe("none"),
    );
    await userEvent.click(rules);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Rule actions" }),
    );
    const menu = within(await portal.findByRole("menu"));
    for (const name of ["Edit", "Run…", "Delete"]) {
      const icon = menu.getByRole("menuitem", { name }).querySelector("svg")!;
      expect(icon.getBoundingClientRect().width).toBeLessThanOrEqual(16);
    }
    await userEvent.keyboard("{Escape}");
    const bankSync = sidebar.getByRole("button", { name: "Bank Sync" });
    await waitFor(() =>
      expect(getComputedStyle(bankSync).pointerEvents).not.toBe("none"),
    );
    await userEvent.click(bankSync);
    const reopened = within(
      await canvas.findByRole("region", { name: "Sources" }),
    );
    await userEvent.click(
      await reopened.findByRole("button", { name: "Example bank" }),
    );
    await expect(
      reopened.getByRole("button", { name: "Update key (API Key for Example bank)" }),
    ).toBeVisible();
  }}
/>

<Story
  name="Select a vault ledger"
  args={{ selectLedger: true }}
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sidebar = await canvas.findByRole("region", { name: "Beancount ledger" });
    const ledger = within(sidebar);
    await userEvent.click(
      await ledger.findByRole("button", { name: "Open another project" }),
    );
    const path = ledger.getByRole("textbox", { name: "Project path" });
    await userEvent.type(path, ledgerPath);
    await userEvent.click(ledger.getByRole("button", { name: "Open project" }));
    await canvas.findByRole("heading", { name: "Financial dashboard" });
    await expect(ledger.getByRole("button", { name: "Editor" })).toBeVisible();
    await userEvent.click(await ledger.findByRole("button", { name: receiptPath }));
    await expect(await canvas.findByText(receiptText)).toBeVisible();
  }}
/>
