import URL from "core-js-pure/actual/url/index.js";

// Pure URL parsing supplies no IO authority to the native sandbox.
globalThis.URL ??= URL;
export { run } from "./lunchflow.ts";
