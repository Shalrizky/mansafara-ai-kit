# init

Use `init` when you want Mansafara to preview or initialize project setup.

## Existing Init Preview

```bash
mansafara init --dry-run
mansafara init --scope project --target both --dry-run
mansafara init --target opencode --dry-run
mansafara init --target codex --dry-run
```

`--dry-run` previews shared, OpenCode, and Codex generated files. Plain interactive `init` without `--dry-run` is still deferred.

## New Project Mode

```bash
mansafara init --new --dry-run
mansafara init --new --dry-run --preset minimal
mansafara init --new --dry-run --preset recommended
mansafara init --new --dry-run --preset full
mansafara init --new --dry-run --profile company-profile
mansafara init --new --yes
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview generated files and write nothing. |
| `--new` | Use new-project mode before app scaffolding exists. |
| `--yes` | Explicit write confirmation for supported new-project writes. |
| `--target` | Choose `opencode`, `codex`, or `both`. |
| `--scope` | Choose `project`, `global`, or `both`; current writes are project-local only. |
| `--profile` | Store profile metadata in `ai-stack.config.json`. |
| `--preset` | Choose `minimal`, `recommended`, or `full`. |

## Writes

`init --new --yes` can write only project-local managed files:

- `AGENTS.md`
- `ai-stack.config.json`
- `ai-stack.lock.json`
- `.agents/skills/*`
- `opencode.jsonc`
- `.opencode/*`
- `.codex/*`

It does not scaffold apps, install dependencies, run native init, patch global files, or use the network.
