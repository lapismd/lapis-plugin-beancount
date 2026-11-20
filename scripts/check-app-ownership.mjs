import { readdirSync, readFileSync } from "node:fs";

const root = new URL("../src/", import.meta.url);
const globalObject = String.raw`(?:globalThis|window|self|global)`;
const ambient = new RegExp(
  String.raw`\b${globalObject}\s*(?:\?\.|\.)\s*app\b|\b${globalObject}\s*(?:\?\.)?\s*\[\s*["']app["']\s*\]|\{[^{}]*\bapp\b[^{}]*\}\s*=\s*${globalObject}\b`,
  "u",
);

for (const file of readdirSync(root, { recursive: true, encoding: "utf8" })) {
  if (!/\.(?:svelte|[cm]?[jt]sx?)$/u.test(file)) continue;
  if (ambient.test(readFileSync(new URL(file, root), "utf8"))) {
    throw new Error(`Ambient App reference in ${file}`);
  }
}
console.log("App ownership audit passed.");
