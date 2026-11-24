import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
const entries = Object.values(index.entries);
const spec = entries.filter(({ title }) => title.startsWith("Specification/"));
const shell = entries.filter(
  ({ title, type }) => title === "Plugins/Beancount/Shell" && type === "story",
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
console.log(
  `Built catalog contains ${spec.length} spec pages and ${shell.length} shell stories.`,
);
