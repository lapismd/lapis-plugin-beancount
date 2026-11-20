# Beancount

| ID | Requirement |
| --- | --- |
| LN-BEAN-001 | The first-party external plugin MUST use runtime ID `beancount` and stay opt-in. |
| LN-BEAN-002 | The preview MUST mount the full Studio application, including its navigation, routes, and settings, in a `beancount-studio` Lapis WorkspaceShell leaf. The leaf MUST use its owning App and MUST release its controller and editor when closed. |
| LN-BEAN-003 | The preview MUST associate `*.beancount` with a dedicated Lapis source editor view. The Studio Editor route for a vault ledger and the file view MUST use the Beancount language on the host’s CodeMirror runtime. Beancount identifiers MUST meet text contrast in light and dark themes. A revision-aware Studio save MUST update the vault and refresh the dashboard. A stale revision MUST preserve the user’s draft. |
| LN-BEAN-004 | The Storybook preview MUST use isolated synthetic vault data and a fixed clock. Shell stories MUST fill the Storybook Canvas without an outer inset. They MUST cover keyboard navigation, responsive layout, themes, and accessibility. Stories MUST support navigation when the nested sidebar changes layout at startup. |
| LN-BEAN-005 | Temporary Studio packages MUST be installed from verified pnpm archives in an isolated checkout. The tracked manifest and lockfile MUST remain portable. The built browser module audit MUST reject duplicate host runtimes and Studio server imports. |
| LN-BEAN-006 | The production plugin MUST register its Studio view, file editor association, command, and ribbon through the Lapis plugin lifecycle and MUST scope each project to an explicit vault ledger entry file. |
| LN-BEAN-007 | Desktop and web MUST qualify vault-relative include resolution, file-change refresh, and revision-safe persistence before production promotion. |
