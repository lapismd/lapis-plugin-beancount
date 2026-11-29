import type { Preview } from "@storybook/svelte-vite";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/source-code-pro";
import "@lapismd/design-core/storybook.css";
import { syncCatalogStoryLayout } from "@lapismd/design-core/storybook/catalog-layout";
import "@lapismd/design-core/themes/lapis.css";
import "@lapis-notes/ui/theme.css";
import "./preview.css";

const preview: Preview = {
  tags: ["test"],
  initialGlobals: { theme: "lapis", colorMode: "light" },
  globalTypes: {
    theme: {
      description: "Brand theme",
      toolbar: {
        icon: "paintbrush",
        items: [
          { value: "default", title: "Default" },
          { value: "lapis", title: "Lapis" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (story, context) => {
      const { globals } = context;
      syncCatalogStoryLayout(document, context);
      document.documentElement.setAttribute(
        "data-ui-theme",
        String(globals.theme ?? "lapis"),
      );
      document.documentElement.classList.toggle(
        "dark",
        globals.colorMode === "dark",
      );
      return story();
    },
  ],
  parameters: {
    layout: "fullscreen",
    a11y: { test: "error" },
    backgrounds: { disable: true },
    viewport: {
      options: {
        compact: {
          name: "Compact",
          styles: { width: "390px", height: "740px" },
        },
      },
    },
    docs: { toc: { headingSelector: "h2, h3", title: "On this page" } },
    options: {
      storySort: {
        order: [
          "Specification",
          [
            "Specification governance",
            "Plugins",
            ["Beancount", ["Implementation plan"]],
            "Verification",
          ],
          "Plugins",
          ["Beancount", ["Shell", "Registry Screenshots"]],
          "*",
        ],
      },
    },
  },
};

export default preview;
