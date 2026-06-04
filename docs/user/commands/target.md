# target

Use `target` to add or remove OpenCode/Codex target setup.

```bash
mansafara target add opencode --dry-run
mansafara target add codex --dry-run
mansafara target add both --dry-run
mansafara target remove opencode --dry-run
mansafara target remove codex --dry-run
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview target config, lockfile, and adapter actions without writing. |

## Writes

Target add can write project-local generated files when run without dry-run. Target remove updates config/lockfile metadata and does not delete user-owned target files.
