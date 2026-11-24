# Implementation plan

## Slice 1 — Local repository and governance

Bootstrap the first-party external package, manifest, Jujutsu history, and the Tasks and Docs spec and validation conventions. Keep the preview private, the plugin opt-in, and local qualification separate from hosted publication.

## Slice 2 — Full Studio application and file editor in Storybook

1. Mount the full Studio application inside a Lapis workspace leaf. Reuse Studio’s shell, controller, routes, and settings. Inject a Lapis editor on Studio’s physical ledger Editor route with file path, source text, revision, and a revision-aware save callback.
2. Boot a public Lapis App with a memory vault and database, register the Studio leaf and default left ledger sidebar, and mount the public WorkspaceShell. Seed a balanced, synthetic ledger and a fixed clock. Close and reopen leaves through the same App to exercise vault persistence and controller teardown.
3. Register a separate Lapis file view for `*.beancount`. Share one Beancount language registration, CodeMirror runtime, Lezer resolution, and Studio editor extensions between the two editors. Keep draft text and its original revision on a rejected Studio save.
4. Build Studio at a recorded revision. Install pnpm archives for the required unpublished dependency closure in an isolated checkout. Verify name, version, and SHA-256 for each archive. Retain source and license notices and record the resolved dependency graph. Exclude server code from the browser and keep Studio styles scoped to the leaf.
5. Qualify source and consumer checks, package contents, cold Storybook build, keyboard, narrow layouts, themes, accessibility, save/reload, revision conflict, and a fresh fixture. Keep visual approval pending.

## Bank Sync

Use Studio’s existing application service UI and its request boundary in the
Lapis preview. The Bank Sync story uses the same synthetic connectors and
ledger as Studio’s catalog. The owning preview App retains fixture service
state across Studio leaf lifetimes and uses the vault’s revision checks for
ledger writes. Synthetic credentials are seeded into App SecretStorage under
the plugin, vault, project, and source namespace. The fixture accepts write-only
value updates and exposes references and availability to Studio.

Production needs a Lapis host admission for Beancount application requests and
a persistent, scoped credential binding. The pinned API’s `SecretStorage` is
in-memory and its plugin service registry accepts language services. The local
host needs a write-only credential operation, opaque source references, and
provider egress scoped to the configured connector. Plug the host service into
the existing Studio request boundary for account discovery, sync, review,
history, merchants, reconciliation, and rules.

Persist connection settings and source checkpoints, raw source identities,
review decisions, and operation receipts in local files alongside the ledger
or under app-local storage for that vault. Use revision-checked ledger writes
and stable import IDs, so retry and index rebuild preserve accepted imports
and avoid duplicates. Keep database tables as derived indexes. Qualify
credential persistence after a cold start, vault isolation, recovery after
deleting the database, and idempotent import replay with mock providers on
each supported host before enabling live access.

## Later slices

1. Move registration into the production opt-in plugin. Register the Studio view, ledger sidebar, file editor association, command, and ribbon with the owning App. Qualify enable, unload, and reopen on desktop and web.
2. Introduce explicit vault ledger entry selection and vault-relative includes. Validate missing includes and out-of-root paths, file-change refresh, and revision-safe persistence on both hosts. Qualify production report and editor coverage before enabling live bank connections.
3. Confirm distribution terms for the combined bundle and retain the required notices and corresponding source. Create the GitHub remote and enable CI, Pages, and required validation on `main` once cleared.
4. Publish the required Studio packages, replace archive overrides with npm ranges, and qualify a fresh frozen registry-only install before publishing the plugin through the sibling release workflow.

Beancount language support and Studio extensions are defined in the [Studio language specification](https://github.com/beancount-js/beancount/blob/beancount-studio/spec/src/beancount-language.md).
