# remove

Use `remove` to remove pack metadata conservatively.

```bash
mansafara remove hallmark --dry-run
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview config and lockfile updates without writing. |

## Writes

Remove updates config and lockfile plans. Deleting user-owned files is avoided. File deletion remains conservative and tied to managed lockfile entries.
