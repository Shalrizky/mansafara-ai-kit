# Getting Started

Mansafara AI Kit is a CLI package manager for AI coding-agent setup. It helps a project generate and manage reusable setup for OpenCode, Codex, RTK, Caveman, and project skills.

Mansafara is **not** a new AI agent. It does not replace OpenCode, Codex, RTK, Caveman, or your editor. It prepares repeatable setup files and keeps those files auditable.

## What It Does

- Detects project shape with `mansafara audit`.
- Previews generated AI setup with `--dry-run` and `--dry`.
- Generates safe project-local setup for explicit write paths.
- Tracks managed project files in `ai-stack.lock.json`.
- Keeps risky integrations disabled unless a later phase explicitly supports them.

## Install Or Run Locally

First decide whether you are using Mansafara as a package user or developing Mansafara itself. See [Install And First Choice](/user/install-and-first-choice) for the full decision tree.

During package development, use:

```bash
pnpm install
pnpm dev doctor
```

After building:

```bash
pnpm build
node dist/cli.js doctor
```

When published, the package exposes the `mansafara` binary.

End users should not have to use `pnpm` specifically. Once published, users can run the package through `npx`, `pnpm dlx`, `yarn dlx`, `bunx`, a global install, or a project script. This repository uses `pnpm` for development.

## Safety Model

Mansafara is native-first and safe by default:

- `audit --apply` previews generated actions only.
- `init --new --dry-run` writes nothing.
- `init --new --yes` writes only project-local managed files.
- Global pack setup remains preview-only.
- Hooks, plugins, MCP config, native installers, native init, network downloads, and app scaffolding are not enabled.

## Common First Commands

For package users after the binary is available:

```bash
mansafara doctor
mansafara audit
mansafara init --new --dry-run --preset recommended
```

For developers working in this repository:

```bash
pnpm dev doctor
pnpm dev init --dry-run
pnpm dev audit
pnpm dev audit --apply
pnpm dev init --new --dry-run --preset minimal
```

Use `--dry-run` first when a command supports it. `--dry` is supported for docs and sync preview commands.
