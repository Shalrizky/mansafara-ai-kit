# Developer Setup

This page is only for people developing Mansafara AI Kit itself.

If you only want to use Mansafara in your own project, read [Install And First Choice](/user/install-and-first-choice) instead.

## Install The Repository

```bash
git clone <mansafara-repo-url>
cd mansafara-ai-kit
pnpm install
```

This repository uses `pnpm` for development because `package.json` declares `pnpm@10.12.1`.

End users of the published CLI should not be forced to use `pnpm`.

## Run The CLI In Development

```bash
pnpm dev doctor
pnpm dev audit
pnpm dev init --dry-run
```

`pnpm dev <args>` runs:

```bash
tsx src/cli.ts <args>
```

## Build And Run The Built CLI

```bash
pnpm build
node dist/cli.js doctor
```

## Test

```bash
pnpm typecheck
pnpm test:run
pnpm build
```

## Docs

```bash
pnpm docs:dev
pnpm docs:build
pnpm dev docs check --dry
```

## Development Rules

- Use plan-builder functions for command tests.
- Keep dry-run commands write-free.
- Send all project-local writes through `writeActions`.
- Do not add hooks, plugins, MCP config writes, native installers, global writes, app scaffolding, or network downloads without a dedicated phase and tests.
