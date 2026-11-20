import type { Plugin } from "vite";
import { hostSingletons } from "./singletons.ts";

export function browserModuleAudit(): Plugin {
  return {
    name: "beancount-browser-module-audit",
    apply: "build",
    generateBundle(_options, bundle) {
      const roots = new Map<string, Set<string>>();
      for (const output of Object.values(bundle)) {
        if (output.type !== "chunk") continue;
        for (const id of Object.keys(output.modules)) {
          if (id.includes("/node_modules/@beancount-js/server/")) {
            this.error(`Studio server runtime appeared in the browser: ${id}`);
          }
          for (const name of hostSingletons) {
            const marker = `/node_modules/${name}/`;
            const index = id.lastIndexOf(marker);
            if (index < 0) continue;
            const set = roots.get(name) ?? new Set<string>();
            set.add(id.slice(0, index + marker.length));
            roots.set(name, set);
          }
        }
      }
      for (const [name, paths] of roots) {
        if (paths.size > 1)
          this.error(
            `Multiple browser instances of ${name}: ${[...paths].join(", ")}`,
          );
      }
      if (!roots.has("@codemirror/state") || !roots.has("@codemirror/view")) {
        this.error(
          "The Beancount preview did not include the shared CodeMirror editor.",
        );
      }
      this.info(
        `Verified ${roots.size} shared browser dependencies and no Studio server code.`,
      );
    },
  };
}
