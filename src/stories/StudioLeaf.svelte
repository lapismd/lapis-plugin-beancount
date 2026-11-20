<script lang="ts">
  import type { WorkspaceLeaf } from "@lapis-notes/api";
  import { createBeancountController } from "@beancount-js/ui/controller";
  import { BeancountApplication } from "@beancount-js/ui/embedded";
  import "@beancount-js/ui/embedded.css";
  import { DateTime } from "luxon";
  import { onDestroy, untrack } from "svelte";
  import LedgerEditor from "./LedgerEditor.svelte";
  import { fixtureDate } from "./ledger-fixture";
  import { createFixtureSource } from "./vault-source";

  let { leaf }: { leaf: WorkspaceLeaf } = $props();
  const app = untrack(() => leaf.app);
  const controller = createBeancountController({
    source: createFixtureSource(app.vault),
    clock: () => DateTime.fromISO(fixtureDate, { zone: "utc" }),
    initialRoute: "/dashboard",
  });
  onDestroy(() => controller.dispose());
</script>

<BeancountApplication {controller} embedded>
  {#snippet ledgerEditor(source)}
    <LedgerEditor {app} {leaf} {source} />
  {/snippet}
</BeancountApplication>
