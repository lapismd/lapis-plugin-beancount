# Beancount plugin repository guidance

Use Jujutsu. Inspect status and diffs before editing, preserve unrelated work, and commit each verified slice in its owning repository.

Keep canonical requirements in `spec/src`. Use spec-validator search and update the owning requirement and verification evidence with protected changes. Run `pnpm spec:check` and the affected quality, unit, package, and Storybook lanes.

Use public Lapis App, workspace, editor, and Design Core exports. Pass App explicitly or derive it from an owning leaf. Do not use an ambient App. Keep the Studio embedding interface in Studio and glue code here. Use the isolated archive installation for temporary Studio dependencies. Keep fixture vault data disposable and visual approval separate from functional validation.
