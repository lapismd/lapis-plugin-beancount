# Registry publication

`registry.json` owns listing copy, media order, alt text and fixed Storybook capture IDs. `pnpm registry:media:capture` generates the committed light, dark, full and preview WebP assets; `pnpm registry:media:check` proves those bytes remain current.

After the matching npm version and stable GitHub release are public from an exact main commit with successful `Validation lanes`, **Publish plugin to registry** rebuilds and tests the installable runtime, prepares the deterministic archive, and uploads a candidate artifact. A live run uses the protected `registry-production` environment to sign the release, upload the immutable archive/checksum pair and dispatch a verified `plugin_release` request to `lapismd/plugin-registry`.

Configure `REGISTRY_PUBLICATION_APPROVED=true` only after review. The `registry-production` environment receives the existing approved `LAPIS_PLUGIN_RELEASE_KEY_ID`, `LAPIS_PLUGIN_RELEASE_PRIVATE_KEY`, `LAPIS_REGISTRY_APP_CLIENT_ID` and `LAPIS_REGISTRY_APP_PRIVATE_KEY` values. The signing key must match the registry-pinned trust root. Source validation workers never receive those secrets.

Dry runs prepare and verify without signing, uploading, dispatching or mutating the registry. Published archive assets are immutable: an incomplete pair or mismatched source requires a patch release. Registry PR merge and production deployment remain independently guarded by the registry repository.
