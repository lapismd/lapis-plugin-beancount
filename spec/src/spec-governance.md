# Specification governance

| ID | Requirement |
| --- | --- |
| LPB-SPEC-001 | The repository MUST keep canonical requirements in `spec/src` with one verification row per ID, ordered mdBook navigation, and a QMD search collection. |
| LPB-SPEC-002 | Protected implementation and tooling changes MUST update their owning canonical specification in the same change. The catalog build MUST index the Studio, ledger navigation, and file editor interaction coverage, including the editor’s toolbar and inline pointer targets. The built preview MUST run these stories with the same fixture behavior and Canvas layout as the browser test lane. Spec and quality checks MUST run the same App ownership audit. |
| LPB-SPEC-003 | Storybook MUST mirror canonical chapters as ordered metadata-only MDX pages. |
| LPB-SPEC-004 | GitHub MUST enforce spec, quality, unit, package, static build, and browser checks before merging. Containerized specification discovery MUST explicitly admit only the Actions checkout as a safe Git directory. Pages and release workflows MUST follow the Lapis conventions and wait for distribution clearance. |
| LPB-SPEC-005 | The public Storybook MUST expose deterministic full-shell registry screenshot stories for the ledger dashboard and Bank Sync. The README MUST show the governed Ledger banner linked directly to the live ledger app-shell frame and show CI, Pages, npm, and Storybook badges. Catalog validation MUST enforce the fixed story names. |
| LPB-SPEC-006 | The npm package MUST use Changesets and trusted publishing from `.github/workflows/release.yml`, scoped to the `lapismd/lapis-plugin-beancount` repository and protected `npm-production` environment. Publication MUST use OIDC, provenance, public access, exact public Studio dependencies, and registry receipt verification. Receipt verification MUST retry boundedly through npm propagation delays while failing closed on absent or mismatched provenance. |
| LPB-SPEC-007 | The official registry release MUST build an installable ESM runtime as `main.mjs` with `styles.css` and a byte-identical manifest. The runtime MUST bundle Studio while externalizing only public Web host modules declared in `manifest.json`; its build MUST reject undeclared bare imports. |
| LPB-SPEC-008 | Registry publication MUST use registry-admitted source metadata and appearance values, deterministic light and dark media from the governed Storybook stories, a deterministic signed `.lapis-plugin` archive, an immutable SHA-256 receipt, an exact-source stable GitHub release, and verified `plugin_release` dispatch to `lapismd/plugin-registry`. Registry qualification MUST install the selected Playwright Chromium before media capture. Marketing copy MUST be measured and painted with bundled Inter inside the fixed left column, preserving the 64px screenshot gap and rejecting missing fonts or measured overflow. Pull requests that can affect registry media MUST reproduce it on hosted Ubuntu, retain the exact generated assets for diagnosis, fail closed when committed bytes drift, and publish those retained bytes unchanged. Qualification MUST retain and upload the candidate directly from the immutable release source rather than relying on an unrelated preview-validation directory. Production signing and dispatch MUST require the protected `registry-production` environment and explicit approval variable; dry runs MUST remain read-only. |

Release package and runtime manifest version: `0.1.4`.

Local Storybook development uses the Tasks and Docs checkout-scoped supervisor with Vite source watching and a verified Studio archive link. Validation and static builds use a fixed source snapshot.

Hosted CI and Pages evidence records failed and succeeding exact-head runs separately so a repaired lane or deployment is not inferred from local validation.

Archive consumer checks cover Studio toolbar commands, direct account editing, and the narrow embedded sidebar.

Bank Sync preview checks use Studio's archived synthetic services. Production evidence requires the persistent host credential and storage contracts.

Bank Sync consumer checks verify sidebar action placement, hover feedback, the Review transaction body surface, bundled bank marks, credential actions and their geometry in both field states, scoped updates, stable references, and embedded toolbar, select, and menu behavior.

The checkout's Vite preview refreshes optimized dependencies when using a linked Studio archive.

The isolated Studio archive projection also provides the Studio parser for vault ledger include discovery. The loader uses the same directive parser as standalone Studio.

The vault selection story uses the packaged plugin lifecycle and starts with an empty project registry.
The packaged shell declares its shared Svelte, Lapis, and CodeMirror libraries as peers.
The vault selection story also opens a referenced text document through the packaged resource viewer.
The revision-conflict story checks editor refresh through the real Lapis vault event bridge.

The editor stories verify that the Lapis monospace font loads in both Beancount editor routes.

The archive consumer checks exercise the published Lapis API’s admitted plugin credential interface.
The packaged manifest and runtime fallback request the same `plugin:secrets` capability exercised by the Bank Sync consumer.

Native bank algorithm modules are qualified separately from installed-host activation. Their bundled public package graph and credential-free broker requests MUST be exercised in the actual native engine before host promotion.

Native bank-client acceptance uses published API 0.6.22, including the singleton
override. Optional capability declarations preserve local-ledger activation.
Source tests prove native dispatch and complete snapshots separately from Studio,
hosted transport, native scheduling and reviewed-import acceptance.

The registry compositor snapshot retains its owning upstream commit and SHA-256
per file. A compositor-only intake does not change the provenance of unrelated
release tooling. Generated-copy regressions inspect all four gallery variants.

The governed Ubuntu worker owns the committed registry raster bytes. Platform
differences found by its unchanged comparison gate are resolved by retaining
the exact diagnostic artifact and reproducing it again on the final PR head,
with copy bounds and image dimensions checked before intake.
