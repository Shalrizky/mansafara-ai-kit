# Flags

Every write command (`init`, `add`, `remove`) supports these flags:

| Flag | Behavior |
|---|---|
| `--dry-run` | Scan, validate, show plan. Write nothing. Run no installers. |
| `--yes` | Use safe defaults. Never overwrite unmanaged files. |
| `--force` | Allow replacement of unmanaged files (creates backup first). |
| `--cwd <path>` | Run against a specific project directory. |
| `--verbose` | Show command output, source paths, and validation details. |
| `--json` | Print machine-readable result for automation. |
| `--no-install` | Generate config/files only. Do not run external install commands. |

## `mansa init` specific flags

| Flag | Behavior |
|---|---|
| `--target <target>` | `opencode`, `codex`, or `both` (default: `both`). |
| `--packs <packs>` | Comma-separated: `superpowers,hallmark` (default: both). |
| `--token-reducers <reducers>` | Comma-separated: `rtk,caveman`. |
| `--skip-token-reducer` | Do not add RTK or Caveman. |
| `--migrate-legacy` | Back up old `ai-stack.config.json` / `ai-stack.lock.json` before writing. |

## `mansa add` specific flags

| Flag | Behavior |
|---|---|
| `--target <target>` | `opencode`, `codex`, or `both`. Determines which configs are patched. |

## `mansa remove` specific flags

Remove uses the lockfile to determine which files to delete. No additional target flag is needed.

## Safe default rule

`--yes` always chooses the safest non-destructive option:

- Existing unmanaged file → **skip** (not replace)
- Existing managed file → **update managed content only**
- Existing global RTK → **use existing** (not reinstall)
- Existing Caveman → **skip** (not reinstall)

`--force` upgrades "skip" to "backup and replace" for managed-content conflicts. Unmanaged files still get a backup before replacement.
