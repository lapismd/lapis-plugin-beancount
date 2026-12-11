import {
  defineConfig,
  singleIdVerification,
  tableRequirements,
} from "@lapismd/spec-validator";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const packageVersion = require("./package.json").version;

const governance = "spec/src/spec-governance.md";
const plugin = "spec/src/plugins/beancount/index.md";

export default defineConfig(tableRequirements(), {
  name: "lapis-plugin-beancount",
  idPattern: /^(?:LN-BEAN|LPB-SPEC)-\d{3}$/,
  ruleIds: {
    summary: "LPB-SPEC-001",
    governance: "LPB-SPEC-001",
    verification: "LPB-SPEC-001",
    book: "LPB-SPEC-001",
    bookIgnore: "LPB-SPEC-001",
    qmd: "LPB-SPEC-001",
    packageManifest: "LN-BEAN-001",
    specFirst: "LPB-SPEC-002",
    storybookMirrors: "LPB-SPEC-003",
    internal: "LPB-SPEC-001",
  },
  validators: {
    summary: true,
    governance: {
      acceptance: false,
      normative: true,
      proseLimits: false,
      references: true,
      changeMap: false,
    },
    verification: singleIdVerification({
      headers: {
        ids: ["ID"],
        status: ["Status"],
        evidence: ["Evidence"],
        required: [],
      },
      statuses: ["Implemented", "Planned", "Visual pending"],
    }),
    book: true,
    qmd: {
      collection: "lapis-plugin-beancount-spec",
      configPath: ".qmd/index.yml",
    },
    storybookMirrors: {
      style: "src-spec-mdx",
      directory: "stories/spec",
      titlePrefix: "Specification",
      verifyTarget: true,
      verifyTitle: true,
      verifyContent: true,
      previewPath: ".storybook/preview.ts",
      verifyOrder: true,
    },
    packageManifest: {
      name: "@lapis-notes/lapis-plugin-beancount",
      version: packageVersion,
      privateAllowed: true,
      portableDependencies: true,
      manifestPath: "manifest.json",
      manifest: {
        id: "beancount",
        distribution: "first-party-external",
        provenance: "official",
        enabledByDefault: false,
      },
    },
    specFirst: {
      dependencyUpdates: true,
      mode: "mapped",
      canonicalPattern:
        "^spec/src/(?:spec-governance|plugins/(?:index|beancount/(?:index|implementation-plan)))\\.md$",
      protected: [
        "^(?:src/|stories/|\\.storybook/|\\.github/|\\.ci/|scripts/|package\\.json$|manifest\\.json$|pnpm-|spec-validator\\.config\\.mjs$|AGENTS\\.md$)",
      ],
      ignore: ["^stories/spec/", "\\.(?:test|spec)\\.[cm]?[jt]sx?$"],
      rules: [
        {
          pattern: "^(?:src/|stories/|\\.storybook/|manifest\\.json$)",
          chapters: [plugin],
        },
        { pattern: ".*", chapters: [governance] },
      ],
    },
  },
  check: {
    build: true,
    first: true,
    lanes: [
      { name: "app-ownership", command: "pnpm", args: ["check:app-ownership"] },
    ],
  },
});
