import { lstatSync } from "node:fs";
import { hostSingletons } from "./singletons.ts";

const studioScope = new URL("../node_modules/@beancount-js", import.meta.url);

export const optimizePreviewDependencies = {
  // Migration-only archive links change real paths without changing the lockfile.
  force: lstatSync(studioScope, { throwIfNoEntry: false })?.isSymbolicLink() ?? false,
  // Vite's dependency pre-bundler parses raw rune modules before their
  // TypeScript transform. Use the ordinary Svelte pipeline for source exports.
  // Keep everything that constructs an editor extension on the same module
  // graph as the host, including through dependency optimization.
  exclude: [
    ...hostSingletons.filter((name) => name.startsWith("@beancount-js/")),
    "@storybook/svelte",
    "svelte",
    ...hostSingletons.filter(
      (name) => name.startsWith("@codemirror/") || name.startsWith("@lezer/"),
    ),
  ],
  // Pre-bundle the plain JavaScript dependencies that need CommonJS interop.
  include: [
    "@internationalized/date",
    "@beancount-js/ui > ajv",
    "@beancount-js/ui > lodash",
    "@beancount-js/ui > sql-formatter",
    "@beancount-js/ui > sql-formatter > nearley",
    "@lapis-notes/api > @iconify/utils > debug",
    "@lapismd/design-core > @lapismd/mira > unified",
    "@lapismd/design-core > @lapismd/mira > rehype-highlight > lowlight",
    "@lapismd/design-core > @lapismd/mira > remark-frontmatter",
    "@lapismd/design-core > @lapismd/mira > remark-emoji",
  ],
  esbuildOptions: { target: "esnext" },
};
