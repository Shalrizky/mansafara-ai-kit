# docs

Use `docs` commands to preview documentation maintenance.

```bash
mansafara docs update --dry-run
mansafara docs update --dry
mansafara docs check --dry-run
mansafara docs check --dry
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview docs update/check work without writing. |
| `--dry` | Alias for `--dry-run`. |

## Writes

Docs commands are preview-only in Phase 10. They do not rewrite documentation automatically.
