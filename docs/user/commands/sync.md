# sync

Use `sync` to preview future config/lockfile synchronization.

```bash
mansafara sync --dry-run
mansafara sync --dry
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview sync work without writing. |
| `--dry` | Alias for `--dry-run`. |

## Writes

Sync is report-only right now. It writes nothing unless a later implementation enables safe write mode.
