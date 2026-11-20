<script lang="ts">
  import type { BeancountController } from "@beancount-js/ui/controller";
  import { BeancountLedgerSidebar } from "@beancount-js/ui/embedded";
  import { Button } from "@lapismd/design-core/shadcn/button";
  import type { Readable } from "svelte/store";

  let {
    studio,
    openStudio,
  }: {
    studio: Readable<BeancountController | undefined>;
    openStudio: () => void;
  } = $props();
</script>

{#if $studio}
  {#key $studio}
    <BeancountLedgerSidebar controller={$studio} onNavigate={openStudio} />
  {/key}
{:else}
  <div class="placeholder">
    <Button variant="outline" onclick={openStudio}>Open Beancount Studio</Button
    >
  </div>
{/if}

<style>
  .placeholder {
    padding: 0.5rem;
  }
</style>
