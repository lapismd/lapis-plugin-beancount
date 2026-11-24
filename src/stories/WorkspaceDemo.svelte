<script lang="ts">
  import {
    WorkspaceShell,
    type WorkspaceShellProps,
  } from "@lapis-notes/workspace";
  import type { App } from "@lapis-notes/api";
  import { onMount } from "svelte";
  import { bootWorkspace, storyApps } from "./workspace-demo";

  let {
    displayMode = "desktop",
    bankSync = false,
  }: {
    displayMode?: WorkspaceShellProps["displayMode"];
    bankSync?: boolean;
  } = $props();
  let app = $state<App>();
  let root: HTMLElement;
  let error = $state("");

  onMount(() => {
    let stopped = false;
    const runtime = bootWorkspace(bankSync);
    void runtime
      .then((instance) => {
        if (stopped) return;
        storyApps.set(root, instance.app);
        app = instance.app;
      })
      .catch((cause) => {
        if (!stopped) error = String(cause);
      });
    return () => {
      stopped = true;
      storyApps.delete(root);
      void runtime.then(
        (instance) => instance.dispose().catch((cause) => console.error(cause)),
        () => {},
      );
    };
  });
</script>

<div bind:this={root} class="workspace-demo" data-beancount-story>
  {#if error}
    <p role="alert">{error}</p>
  {:else if app}
    <WorkspaceShell
      {app}
      {displayMode}
      workspaceLabel="Lapis Notes"
      popoutHost={null}
    />
  {:else}
    <p role="status">Opening the Lapis workspace…</p>
  {/if}
</div>

<style>
  .workspace-demo {
    width: 100%;
    height: 100dvh;
    min-width: 0;
    overflow: hidden;
  }
  .workspace-demo :global(.beancount-identifier),
  .workspace-demo
    :global([data-language="beancount"] .cm-lineNumbers .cm-activeLineGutter) {
    color: var(--foreground);
    font-weight: 600;
  }
</style>
