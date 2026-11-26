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
ledger writes. The preview host admits only Beancount’s `plugin:secrets` capability. Synthetic credentials are seeded through `Plugin.secrets` into its disposable vault-scoped store. Each slot is named for the project and source. The fixture accepts write-only
value updates and exposes references and availability to Studio.

Desktop is the first production host. Its admitted vault session will supply
Beancount operations to the plugin, following the native Tasks port. The plugin
maps Studio requests onto typed operations and keeps project and provider scope
inside each admitted vault. The native host verifies the ledger path and
connection before any write or provider request. The protocol credential
exchange uses a write-only value and returns configured status. Studio's
adapter supplies opaque references to the existing UI.

The shared Rust implementation owns provider requests and any background work.
Desktop uses the Lapis Keychain service. Hosted Server follows using the same
contract, authenticated vault admission, and encrypted installation-local key
storage. Standalone web keeps the local ledger features and reports bank
services as unavailable.

Persist connection settings, source checkpoints, fetched transaction identities,
review decisions, and operation receipts as versioned records under
`.lapis/beancount/` within the vault. Use revision-checked native ledger writes
and stable import IDs. Derived database state can be recreated from the vault
records. Qualify recovery after interrupted writes, duplicate-free replay,
database removal, key rotation, and vault isolation.

## Production slices

1. Register the opt-in plugin lifecycle and explicit vault project selection.
   The packaged plugin is exercised in Storybook. Qualify Desktop and web
   activation, resource resolution, file-change refresh, and revision-safe
   editing on the actual hosts before promoting it.
2. Implement the admitted protocol, shared native state, and Desktop transport.
   Start with mock Lunch Flow discovery, sync, history, review, and acceptance.
   Qualify cold restart and persistence in the Desktop WebView.
3. Add Monzo and Starling, reconciliation, merchant search and backfill,
   source-scoped merchant review, Brandfetch matching and refresh, and rules
   for pending imports and the live ledger. Qualify each through the existing
   Studio screens with mock providers before enabling real connectors.
4. Adopt the same shared service on hosted Server and qualify authenticated
   admission, encrypted credential custody, and the full workflow.
5. Confirm distribution terms for the combined bundle and retain the required
   notices and corresponding source. Create the GitHub remote and enable CI,
   Pages, and required validation on `main` once cleared. Publish the required
   Studio packages, replace archive overrides with npm ranges, and qualify a
   fresh frozen registry-only install before publishing the plugin.

Beancount language support and Studio extensions are defined in the [Studio language specification](https://github.com/beancount-js/beancount/blob/beancount-studio/spec/src/beancount-language.md).
