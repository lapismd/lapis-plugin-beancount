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

[Open the full Beancount app shell in Storybook](https://lapismd.github.io/lapis-plugin-beancount/?path=/story/plugins-beancount-registry-screenshots--ledger-dashboard), or review the deterministic Bank Sync frame under **Plugins / Beancount / Registry Screenshots**.

The [specification](spec/src/plugins/beancount/index.md) covers the plugin contract. The [implementation plan](spec/src/plugins/beancount/implementation-plan.md) describes the preview, vault integration, and distribution milestones.

Use `pnpm spec:check` to validate the spec and `pnpm spec:search Beancount` to find requirements. When QMD is unavailable, search with `rg -n Beancount spec/src`.

The **Bank Sync with fixture data** story opens Studio’s Bank Sync UI with a
disposable ledger and synthetic connections. Production credential storage and
bank access require the Lapis host integration described in the implementation
plan.

## Run the preview

1. Install Studio's frozen workspace dependencies in the adjacent Studio repository and check out the committed embedding changes.
2. Run `pnpm install --frozen-lockfile --strict-peer-dependencies --ignore-pnpmfile` here.
3. Run `pnpm archive:pack`. It builds the Studio package closure and prints the path to its archive receipt. Pass a Studio checkout path as an argument if it lives elsewhere.
4. Run `pnpm preview:dev -- <archives.json>` and open [Storybook](http://127.0.0.1:6006/). The verified Studio install is linked into the checkout. Storybook uses the same Vite dev supervisor as Tasks and Docs and watches the checkout directly. Use `pnpm storybook:stop` and `pnpm storybook:restart` to manage the server. Set `STORYBOOK_PORT` in `.env.storybook.local` to override the default port. Stop Storybook before changing the Studio archive receipt. Find **Plugins / Beancount / Shell**.

`pnpm preview:validate -- <archives.json>` runs the archive-backed quality, unit, package, interaction, accessibility, and static-build checks. `pnpm preview:build -- <archives.json>` runs the static build by itself. Both default to the pinned Lapis CI image on a local Docker engine. Set `LAPIS_BEANCOUNT_DOCKER_CONTEXT` to select the local engine or `LAPIS_BEANCOUNT_VALIDATION_RUNTIME=native` to run the isolated checks on this machine. The runner prints the checkout location, which contains the archive receipt, installed lockfile, and any static output. Run `pnpm spec:check` from the source checkout for the history-aware spec-first check.

The archived Studio accounting engine is GPL-2.0-only. Keep the preview local pending distribution clearance. The prepared GitHub workflow requires a reachable Studio revision and `BEANCOUNT_PREVIEW_DISTRIBUTION_APPROVED=true` before hosted archive builds or Pages. The npm release readiness job also requires registry-only dependencies and an explicit publication setting.
