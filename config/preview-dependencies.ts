export const optimizePreviewDependencies = {
  // Vite's dependency pre-bundler parses raw rune modules before their
  // TypeScript transform. Use the ordinary Svelte pipeline for source exports.
  exclude: ["@beancount-js/ui"],
  include: ["@beancount-js/ui > lodash"],
  esbuildOptions: { target: "esnext" },
};
