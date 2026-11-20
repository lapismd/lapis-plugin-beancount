import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const [mode, receipt, ...args] = process.argv
  .slice(2)
  .filter((arg) => arg !== "--");
if (!["validate", "build", "dev"].includes(mode) || !receipt) {
  throw new Error("Pass the archives.json path printed by pnpm archive:pack.");
}
const native =
  mode === "dev" || process.env.LAPIS_BEANCOUNT_VALIDATION_RUNTIME === "native";
const environment = {
  ...process.env,
  BEANCOUNT_PREVIEW_WORKER: "1",
  STORYBOOK_DISABLE_TELEMETRY: "1",
};
const tracked = execFileSync("jj", ["file", "list", "-r", "@"], {
  encoding: "utf8",
})
  .trim()
  .split("\n");
const runRoot = resolve(".local/validation");
mkdirSync(runRoot, { recursive: true });
const run = mkdtempSync(join(runRoot, `${mode}-`));
for (const path of tracked) {
  mkdirSync(dirname(join(run, path)), { recursive: true });
  copyFileSync(path, join(run, path));
}
const sourceReceipt = resolve(receipt);
const input = dirname(sourceReceipt);
console.log(`Preview checkout: ${run}`);
const workerArgs = ["scripts/preview-worker.mjs", mode, ...args];
const options = { stdio: "inherit", cwd: run };
let result;
if (native) {
  result = spawnSync(process.execPath, [...workerArgs], {
    ...options,
    env: {
      ...environment,
      BEANCOUNT_PREVIEW_RECEIPT: sourceReceipt,
    },
  });
} else {
  const context =
    process.env.LAPIS_BEANCOUNT_DOCKER_CONTEXT ??
    execFileSync("docker", ["context", "show"], { encoding: "utf8" }).trim();
  const endpoint = execFileSync(
    "docker",
    ["context", "inspect", context, "--format", "{{.Endpoints.docker.Host}}"],
    { encoding: "utf8" },
  ).trim();
  if (!/^(unix|npipe):\/\//.test(endpoint)) {
    throw new Error(
      "Use LAPIS_BEANCOUNT_DOCKER_CONTEXT to select a local engine, or request native validation with LAPIS_BEANCOUNT_VALIDATION_RUNTIME=native.",
    );
  }
  const { base } = JSON.parse(readFileSync(".ci/images.json", "utf8"));
  const packageManager = JSON.parse(
    readFileSync("package.json", "utf8"),
  ).packageManager;
  result = spawnSync(
    "docker",
    [
      "--context",
      context,
      "run",
      "--rm",
      "--init",
      "--platform",
      "linux/amd64",
      "--shm-size",
      "2g",
      "--mount",
      `type=bind,source=${run},target=/work`,
      "--mount",
      `type=bind,source=${input},target=/archives,readonly`,
      "--workdir",
      "/work",
      "--env",
      "BEANCOUNT_PREVIEW_WORKER=1",
      "--env",
      "STORYBOOK_DISABLE_TELEMETRY=1",
      "--env",
      `BEANCOUNT_PREVIEW_RECEIPT=/archives/${sourceReceipt.slice(input.length + 1)}`,
      "--entrypoint",
      "npm",
      `${base.image}@${base.digest}`,
      "exec",
      "--yes",
      `--package=${packageManager}`,
      "--",
      "node",
      ...workerArgs,
    ],
    options,
  );
}
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
