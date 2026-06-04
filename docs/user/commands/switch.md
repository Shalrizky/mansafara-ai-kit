# switch

Use `switch` to change the active target.

```bash
mansafara switch opencode
mansafara switch codex
mansafara switch both
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview the `activeTarget` config change. |

## Writes

Switch changes config only. It does not generate or remove OpenCode/Codex files.

Use `--dry-run` only when you want to preview the config change first.
