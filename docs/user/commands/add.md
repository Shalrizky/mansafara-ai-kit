# add

Use `add` to add one or more packs.

```bash
mansafara add hallmark --scope project --dry-run
mansafara add hallmark taste-skill --scope project --dry-run
mansafara add rtk --scope project --dry-run
mansafara add caveman --scope project --dry-run
mansafara add rtk --scope global --dry-run
mansafara add caveman --scope global --dry-run
mansafara add understand-anything --as audit --dry-run
mansafara add codegraph --as mcp --dry-run
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--scope project` | Generate project-local config, lockfile, and safe skills where supported. |
| `--scope global` | Preview global/native setup only in this phase. |
| `--mode` | Store a mode label for the pack. |
| `--as` | Store a representation type such as `audit` or `mcp`. |
| `--dry-run` | Preview without writing. |

## RTK And Caveman Through Add

`add rtk --scope project` creates a fallback skill preview, not native RTK installation.

`add caveman --scope project` creates a passive skill preview, not Caveman source installation.

## Writes

Project-scope add can write supported safe files when run without `--dry-run`. Global-scope add is preview-only.
