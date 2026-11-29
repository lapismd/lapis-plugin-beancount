import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
const entries = Object.values(index.entries);
const spec = entries.filter(({ title }) => title.startsWith("Specification/"));
const shell = entries.filter(
  ({ title, type }) => title === "Plugins/Beancount/Shell" && type === "story",
);
const registry = entries.filter(
  ({ title, type }) =>
    title === "Plugins/Beancount/Registry Screenshots" && type === "story",
);
const summary = readFileSync("spec/src/SUMMARY.md", "utf8");
assert.equal(spec.length, [...summary.matchAll(/^\s*- \[/gm)].length);
assert.deepEqual(shell.map(({ name }) => name).sort(), [
  "Bank Sync with fixture data",
  "Compact dark workspace",
  "Edit and reopen",
  "Open a Beancount file",
  "Revision conflict",
  "Select a vault ledger",
]);
assert.deepEqual(registry.map(({ name }) => name).sort(), [
  "Bank Sync",
  "Ledger dashboard",
]);
console.log(
  `Built catalog contains ${spec.length} spec pages, ${shell.length} shell stories and ${registry.length} registry screenshot stories.`,
);
