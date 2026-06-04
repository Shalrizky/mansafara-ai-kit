# Docs Maintenance

Docs live in `docs/` and are built with VitePress.

## User Docs

Update user docs when command behavior, pack behavior, generated files, or safety rules change.

Important pages:

- `docs/user/commands.md`
- `docs/user/packs.md`
- setup guides under `docs/user/`

## Developer Docs

Update developer docs when architecture, folder structure, tests, command patterns, or pack conventions change.

Important pages:

- `docs/developer/architecture.md`
- `docs/developer/project-structure.md`
- `docs/developer/adding-packs.md`
- `docs/developer/adding-commands.md`

## CLI Helpers

```bash
mansafara docs update --dry
mansafara docs check --dry
```

These commands are report-only right now. They do not rewrite documentation automatically.

## Required Before Finishing Docs Work

```bash
pnpm docs:build
pnpm test:run
```
