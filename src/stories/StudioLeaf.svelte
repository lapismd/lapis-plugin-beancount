<script lang="ts">
  import type { WorkspaceLeaf } from "@lapis-notes/api";
  import type { BeancountController } from "@beancount-js/ui/controller";
  import { BeancountApplication } from "@beancount-js/ui/embedded";
  import "@beancount-js/ui/embedded.css";
  import LedgerEditor from "./LedgerEditor.svelte";

  let {
    leaf,
    controller,
  }: { leaf: WorkspaceLeaf; controller: BeancountController } = $props();
</script>

<BeancountApplication {controller} embedded>
  {#snippet ledgerEditor(source)}
    <LedgerEditor app={leaf.app} {leaf} {source} />
  {/snippet}
</BeancountApplication>
