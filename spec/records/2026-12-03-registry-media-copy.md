# Registry marketing copy intake

The live registry audit reproduced clipping in both Beancount gallery cards.
The exact `pnpm test -- scripts/registry-media-layout.test.mjs` command initially
reported two failures and 57 passes. After regeneration it reports 59 passes,
including the two gap regressions across all four variants.

The compositor is an exact intake from its owning Lapis Plugins source commit
`59b49ca5fb3700190e386de4a0aa875c33936489`. Its per-file commit and SHA-256 are
recorded in the existing vendor provenance, retaining the original revision for
unrelated release tooling. No consumer layout workaround was added.

Bundled Inter is measured and painted by Chromium. Copy stays within the fixed
left column and outside the 64px screenshot gap. Missing fonts and actual
horizontal or vertical overflow fail generation. All 16 declared registry
outputs were regenerated from their exact governed stories.

Local checks pass on the frozen public dependency graph: specification and App
ownership, quality with zero Svelte warnings, all 59 unit cases, all eight
Storybook interaction/accessibility cases, package and native-module builds,
publint, cold static catalog build, and exact reproduction of all 16 images.
An initially stale API 0.6.16 installation caused three type errors; installing
the declared frozen API 0.6.22 graph resolved them without source changes.

These are local media and package results. Hosted Ubuntu registry qualification,
visual approval and publication remain separate; no release was dispatched.

Hosted Ubuntu media run `47221666379` exposed platform raster differences.
The committed files now retain the exact 16 outputs from its governed artifact
`registry-media-bd48b798ea7c2a23bf0ed7570a4ae908250be2b8`, with dimensions and
clear copy gaps checked before intake. The final PR head must reproduce these
Ubuntu bytes unchanged before merge.
