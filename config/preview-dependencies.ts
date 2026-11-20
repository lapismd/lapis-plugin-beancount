export const optimizePreviewDependencies = {
  // Vite's dependency pre-bundler parses raw rune modules before their
  // TypeScript transform. Use the ordinary Svelte pipeline for source exports.
  exclude: ["@beancount-js/ui"],
  // Pre-bundle the plain JavaScript dependencies that need CommonJS interop.
  include: [
    "@beancount-js/ui > ajv",
    "@beancount-js/ui > lodash",
    "@beancount-js/ui > sql-formatter",
    "@lapis-notes/api > @iconify/utils > debug",
    "@lapismd/design-core > @lapismd/mira > unified",
    "@lapismd/design-core > @lapismd/mira > rehype-highlight > lowlight",
    "@lapismd/design-core > @lapismd/mira > remark-frontmatter",
    "@lapismd/design-core > @lapismd/mira > remark-emoji",
  ],
  esbuildOptions: { target: "esnext" },
};
