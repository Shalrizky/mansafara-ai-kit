# Commands Overview

Mansafara commands are grouped by what the user is trying to decide.

## First Checks

- [doctor](/user/commands/doctor): verify the CLI and runtime.

## Setup

- [init](/user/commands/init): open the setup wizard or run new-project setup directly.
- [audit](/user/commands/audit): inspect an existing project and preview a composed setup.

## Packs

- [add](/user/commands/add): add safe project skills or run explicit upstream global/native pack installers.
- [remove](/user/commands/remove): remove pack metadata conservatively.

## Targets

- [target](/user/commands/target): add or remove OpenCode/Codex target files.
- [switch](/user/commands/switch): change the active target only.

## Native/Source Packs

- [rtk](/user/commands/rtk): RTK native-first planning and detection.
- [caveman](/user/commands/caveman): Caveman passive/source-first planning.

## Maintenance

- [docs](/user/commands/docs): preview docs update/check coverage.
- [sync](/user/commands/sync): preview future config/lockfile sync.

## Flag Cheat Sheet

| Flag | Meaning | Used By |
| --- | --- | --- |
| `--dry-run` | Preview file actions without writing. Optional when you want to inspect first. | `init`, `add`, `remove`, `target`, `switch`, `docs`, `sync` |
| `--dry` | Short alias for preview mode. | `docs`, `sync` |
| `--new` | Use new-project mode instead of existing-project audit. | `init` |
| `--yes` | Skip prompts and allow supported writes for the selected scope. | `init`, `init --new` |
| `--target` | Choose `opencode`, `codex`, or `both`. | `init`, `rtk enable` |
| `--scope` | Choose `project`, `global`, or `both` where supported. | `init`, `add`, `caveman enable` |
| `--profile` | Store a named new-project profile in config. | `init --new` |
| `--preset` | Choose `minimal`, `recommended`, or `full`. | `init --new` |
| `--json` | Print machine-readable output. | `audit` |
| `--apply` | Compose an apply preview; does not write. | `audit` |

If `mansafara` is not available in your shell, read [Install And First Choice](/user/install-and-first-choice) and [Install Routes](/user/install-routes). In this repository use `pnpm dev <command>` or `node dist/cli.js <command>` after building.

For the full flag-by-flag explanation, read [Flags Reference](/user/flags).
