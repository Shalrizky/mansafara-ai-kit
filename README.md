# Mansafara AI Kit

Mansafara AI Kit is a CLI package manager for AI coding-agent setup across OpenCode, Codex, RTK, Caveman, and reusable project skills.

This repository includes the current CLI foundation, project-local setup flow, pack registry, audit/composer logic, and a VitePress docs site with separate user and developer docs.

## Documentation

- User docs: `docs/user/getting-started.md`
- User command docs: `docs/user/commands/`
- User pack docs: `docs/user/packs/`
- Developer docs: `docs/developer/architecture.md`
- Developer setup: `docs/developer/getting-started.md`
- Local docs server: `pnpm docs:dev`

## Commands

```bash
pnpm dev doctor
pnpm dev init
pnpm dev init --new --dry-run --preset minimal
pnpm dev audit --apply
pnpm dev docs update --dry
pnpm dev docs check --dry
pnpm dev sync --dry
pnpm typecheck
pnpm test:run
pnpm build
pnpm docs:build
```

After building:

```bash
node dist/cli.js doctor
```

## Current Scope

Included:

- TypeScript CLI package bootstrap.
- `mansafara doctor`.
- Interactive `init` and `init --new` project-local setup.
- Writer, managed blocks, config, and lockfile helpers.
- Shared, OpenCode, and Codex adapters.
- Audit engine, hybrid composer, and policy compiler.
- Pack registry and planned pack modules.
- Preview-only docs and sync command stubs.

Not included yet:

- Real docs update writes.
- Real sync writes.
- Hooks, plugins, MCP config writes, native installers, global writes, app scaffolding, or GitHub Actions.

Template content is currently inline in TypeScript modules. Physical `src/templates/*` files are deferred unless documentation or maintenance work needs them.

See `dev-plan/PLAN-mansafara-final.md` for the full product plan.
