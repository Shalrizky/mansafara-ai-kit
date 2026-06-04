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

Sync is preview-only. It writes nothing in Phase 10.
