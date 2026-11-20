import { execFileSync } from "node:child_process";

const [mode, ...args] = process.argv.slice(2);
const run = (program, arguments_) =>
  execFileSync(program, arguments_, { stdio: "inherit" });
run("node", [
  "scripts/install-studio.mjs",
  process.env.BEANCOUNT_PREVIEW_RECEIPT,
]);
if (mode === "dev") {
  run("pnpm", [
    "exec",
    "storybook",
    "dev",
    "--host",
    "127.0.0.1",
    "--port",
    "6006",
    "--no-open",
    ...args,
  ]);
} else if (mode === "build") {
  run("pnpm", ["build-storybook"]);
} else if (mode === "validate") {
  run("pnpm", ["spec:validate"]);
  run("pnpm", ["check"]);
  run("pnpm", ["test"]);
  run("pnpm", ["build"]);
  run("pnpm", ["exec", "playwright", "install", "chromium"]);
  run("pnpm", ["test:storybook", ...args]);
  run("pnpm", ["build-storybook"]);
} else {
  throw new Error(`Unknown preview mode: ${mode}`);
}
