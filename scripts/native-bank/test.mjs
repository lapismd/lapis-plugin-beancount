import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

// An exact public engine checkout is supplied by CI, never a sibling override.
const engine = resolve(process.argv[2]);
copyFileSync(
  "scripts/native-bank/acceptance.rs",
  resolve(engine, "crates/lapis-plugin-jobs/tests/beancount_native_module.rs"),
);
execFileSync(
  "cargo",
  [
    "test",
    "--locked",
    "-p",
    "lapis-plugin-jobs",
    "--test",
    "beancount_native_module",
  ],
  {
    cwd: engine,
    stdio: "inherit",
    env: {
      ...process.env,
      LAPIS_NATIVE_BANK_MODULE: resolve(".release/native/lunchflow.mjs"),
    },
  },
);
