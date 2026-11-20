# Implementation plan

## Slice 1 — Local repository and governance

Bootstrap the first-party external package, manifest, Jujutsu history, and the Tasks and Docs spec and validation conventions. Keep the preview private, the plugin opt-in, and local qualification separate from hosted publication.

## Slice 2 — Full Studio application and file editor in Storybook

1. Mount the full Studio application inside a Lapis workspace leaf. Reuse Studio’s shell, controller, routes, and settings. Inject a Lapis editor on Studio’s physical ledger Editor route with file path, source text, revision, and a revision-aware save callback.
2. Boot a public Lapis App with a memory vault and database, register the Studio leaf and default left ledger sidebar, and mount the public WorkspaceShell. Seed a balanced, synthetic ledger and a fixed clock. Close and reopen leaves through the same App to exercise vault persistence and controller teardown.
3. Register a separate Lapis file view for `*.beancount`. Share one Beancount language registration, CodeMirror runtime, Lezer resolution, and Studio editor extensions between the two editors. Keep draft text and its original revision on a rejected Studio save.
4. Build Studio at a recorded revision. Install pnpm archives for the required unpublished dependency closure in an isolated checkout. Verify name, version, and SHA-256 for each archive. Retain source and license notices and record the resolved dependency graph. Exclude server code from the browser and keep Studio styles scoped to the leaf.
5. Qualify source and consumer checks, package contents, cold Storybook build, keyboard, narrow layouts, themes, accessibility, save/reload, revision conflict, and a fresh fixture. Keep visual approval pending.

## Later slices

1. Move registration into the production opt-in plugin. Register the Studio view, ledger sidebar, file editor association, command, and ribbon with the owning App. Qualify enable, unload, and reopen on desktop and web.
2. Introduce explicit vault ledger entry selection and vault-relative includes. Validate missing includes and out-of-root paths, file-change refresh, and revision-safe persistence on both hosts. Expand report and editor coverage before considering ingestion or live banks.
3. Confirm distribution terms for the combined bundle and retain the required notices and corresponding source. Create the GitHub remote and enable CI, Pages, and required validation on `main` once cleared.
4. Publish the required Studio packages, replace archive overrides with npm ranges, and qualify a fresh frozen registry-only install before publishing the plugin through the sibling release workflow.

Beancount language support and Studio extensions are defined in the [Studio language specification](https://github.com/beancount-js/beancount/blob/beancount-studio/spec/src/beancount-language.md).
