# Lapis Notes Beancount plugin

[![CI](https://github.com/lapismd/lapis-plugin-beancount/actions/workflows/ci.yml/badge.svg)](https://github.com/lapismd/lapis-plugin-beancount/actions/workflows/ci.yml)
[![Storybook Pages](https://github.com/lapismd/lapis-plugin-beancount/actions/workflows/publish-storybook-pages.yml/badge.svg)](https://github.com/lapismd/lapis-plugin-beancount/actions/workflows/publish-storybook-pages.yml)
[![npm](https://img.shields.io/npm/v/@lapis-notes/lapis-plugin-beancount.svg)](https://www.npmjs.com/package/@lapis-notes/lapis-plugin-beancount)
[![Storybook](https://img.shields.io/badge/Storybook-full%20app%20shell-ff4785?logo=storybook&logoColor=white)](https://lapismd.github.io/lapis-plugin-beancount/?path=/story/plugins-beancount-registry-screenshots--ledger-dashboard)

A local preview that mounts the full Beancount Studio application in a Lapis
Notes workspace tab. The default left sidebar shows ledger navigation and
settings. Opening a `.beancount` file opens a separate Lapis source editor.
Both editors provide Beancount highlighting, the posting alignment line, and
Studio’s inline pickers.

[![Beancount ledger dashboard embedded in the Lapis Notes app shell](registry-assets/banner.full.webp)](https://lapismd.github.io/lapis-plugin-beancount/iframe.html?id=plugins-beancount-registry-screenshots--ledger-dashboard&viewMode=story)

[Open the full Beancount app shell in Storybook](https://lapismd.github.io/lapis-plugin-beancount/?path=/story/plugins-beancount-registry-screenshots--ledger-dashboard), or review the deterministic Bank Sync frame under **Plugins / Beancount / Registry Screenshots**.

The [specification](spec/src/plugins/beancount/index.md) covers the plugin contract. The [implementation plan](spec/src/plugins/beancount/implementation-plan.md) describes the preview, vault integration, and distribution milestones.

Use `pnpm spec:check` to validate the spec and `pnpm spec:search Beancount` to find requirements. When QMD is unavailable, search with `rg -n Beancount spec/src`.

The **Bank Sync with fixture data** story opens Studio’s Bank Sync UI with a
disposable ledger and synthetic connections. Production credential storage and
bank access require the Lapis host integration described in the implementation
plan.

## Run the preview

1. Run `pnpm install --frozen-lockfile --strict-peer-dependencies --ignore-pnpmfile`.
2. Run `pnpm storybook` and open [Storybook](http://127.0.0.1:6006/). The shared Lapis supervisor runs Vite against this checkout and reloads source changes automatically.
3. Use `pnpm storybook:stop` and `pnpm storybook:restart` to manage the server. Set `STORYBOOK_PORT` in `.env.storybook.local` to override the default port. Find **Plugins / Beancount / Shell**.

Run `pnpm spec:check`, `pnpm check`, `pnpm test`, `pnpm test:storybook`, and `pnpm build-storybook` for the same specification, quality, unit, interaction, accessibility, and static catalog lanes enforced in CI. The plugin consumes the published `@beancount-js` package graph; the older archive path is migration-only and is not part of hosted or release qualification.

The embedded Studio accounting engine and this package are GPL-2.0-only. npm releases use Changesets and trusted publishing from the protected `npm-production` environment with provenance and registry receipt verification.

## Registry release

The official Lapis registry release builds an installable `main.mjs` and `styles.css`, checks every shared import against the public Web host map, captures the governed Storybook media, and produces a deterministic signed `.lapis-plugin` archive. See [registry publishing](docs/registry-publishing.md) for the guarded release and `plugin_release` submission flow.
