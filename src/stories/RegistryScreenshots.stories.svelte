<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { expect, within } from "storybook/test";
  import WorkspaceDemo from "./WorkspaceDemo.svelte";

  const { Story } = defineMeta({
    title: "Plugins/Beancount/Registry Screenshots",
    component: WorkspaceDemo,
    tags: ["registry-media", "visual-pending", "test"],
    parameters: {
      catalogLayout: "full-viewport",
      docs: {
        description: {
          component:
            "Deterministic full-shell states used by the Lapis plugin registry and README gallery.",
        },
      },
    },
  });
</script>

<Story
  name="Ledger dashboard"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("heading", { name: "Financial dashboard" }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole("region", { name: "Beancount ledger" }),
    ).toBeVisible();
  }}
/>

<Story
  name="Bank Sync"
  args={{ bankSync: true }}
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("region", { name: "Sources" }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole("button", { name: "Sync all connections" }),
    ).toBeVisible();
  }}
/>
