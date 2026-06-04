# switch

Use `switch` to change the active target.

```bash
mansafara switch opencode --dry-run
mansafara switch codex --dry-run
mansafara switch both --dry-run
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview the `activeTarget` config change. |

## Writes

Switch changes config only. It does not generate or remove OpenCode/Codex files.
