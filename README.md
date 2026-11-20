# Lapis Notes Beancount plugin

A local preview of Beancount Studio inside the Lapis Notes workspace.

The [specification](spec/src/plugins/beancount/index.md) covers the plugin contract. The [implementation plan](spec/src/plugins/beancount/implementation-plan.md) describes the preview, vault integration, and distribution milestones.

Use `pnpm spec:check` to validate the spec and `pnpm spec:search Beancount` to find requirements. When QMD is unavailable, search with `rg -n Beancount spec/src`.
