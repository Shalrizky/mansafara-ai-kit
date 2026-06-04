# Troubleshooting

## pnpm Is Not On PATH

Use the local pnpm shim or enable pnpm through Corepack. In this development repo, commands may need the local pnpm path if the shell cannot resolve `pnpm`.

## A Command Refuses To Write

That is usually expected. Mansafara refuses writes for:

- `audit --apply`
- global pack setup
- docs update/check
- sync
- interactive `init`

Use `--dry-run` or `--dry` to inspect the plan.

## No Generated Files Appeared

Dry-run commands intentionally write nothing. Check the printed preview list. Only explicit write paths, such as `init --new --yes` or project-scope add without dry-run, may create managed files.

## Risky Integrations Are Missing

Hooks, plugins, MCP config writes, native installers, native init, app scaffolding, global writes, and network downloads are intentionally deferred.
