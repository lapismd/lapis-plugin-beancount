<script lang="ts">
  import { Editor, type App, type WorkspaceLeaf } from "@lapis-notes/api";
  import { EmbeddedEditorSurface } from "@lapis-notes/api/editor";
  import {
    formatLedger,
    showGotoLine,
    type EmbeddedLedgerSource,
  } from "@beancount-js/ui/embedded";
  import { onDestroy, tick, untrack } from "svelte";
  import { BEANCOUNT_SOURCE_VIEW_TYPE } from "./view-types";

  let {
    app,
    leaf,
    source,
  }: {
    app: App;
    leaf: WorkspaceLeaf;
    source: EmbeddedLedgerSource;
  } = $props();

  const initial = untrack(() => source);
  const editor = new Editor(
    initial.contents,
    [],
    untrack(() => app),
  );
  let revision = initial.revision;
  let savedContents = initial.contents;
  let pending = $state(false);
  let error = $state("");
  let status = $state("");
  const line = $derived(source.line);

  onDestroy(() => editor.destroy());

  $effect(() => {
    if (line && Number.isInteger(line) && line > 0) {
      untrack(() =>
        editor.setCursor(Math.min(line, editor.lineCount()) - 1, 0),
      );
    }
  });

  $effect(() => {
    const { contents, revision: nextRevision } = source;
    if (pending || nextRevision === revision) return;
    untrack(() => {
      if (editor.getValue() !== savedContents) return;
      editor.setValue(contents);
      savedContents = contents;
      revision = nextRevision;
    });
  });

  $effect(() =>
    source.registerSaveAction(() => void save(), pending, {
      onFormat: () => formatLedger(editor.cm),
      onGotoLine: () => showGotoLine(editor.cm),
    }),
  );

  async function save() {
    if (pending) return;
    const value = editor.getValue();
    if (value === savedContents) return;
    pending = true;
    error = "";
    status = "";
    try {
      await source.save(value, revision);
      await tick();
      revision = source.revision;
      savedContents = value;
      status = "Ledger saved.";
    } catch (cause) {
      error =
        cause instanceof Error ? cause.message : "Unable to save the ledger.";
    } finally {
      pending = false;
    }
  }
</script>

<section class="ledger-editor" aria-label="Ledger source editor">
  {#if error}<p role="alert">{error}</p>{/if}
  <p class="message" role="status">{status}</p>
  <EmbeddedEditorSurface
    {app}
    {leaf}
    {editor}
    viewType={BEANCOUNT_SOURCE_VIEW_TYPE}
    fallbackLanguage="beancount"
    sourcePath={source.path}
  />
</section>

<style>
  .ledger-editor {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
  }
  p {
    margin: 0;
    padding-inline: 0.5rem;
  }
  .message:empty {
    display: none;
  }
</style>
