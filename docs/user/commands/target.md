# target

Use `target` to add or remove OpenCode/Codex target setup.

```bash
mansafara target add opencode
mansafara target add codex
mansafara target add both
mansafara target remove opencode
mansafara target remove codex
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview target config, lockfile, and adapter actions without writing. |

## Writes

`target add` writes project-local generated files such as:

- `AGENTS.md`
- `ai-stack.config.json`
- `ai-stack.lock.json`
- `.agents/skills/code-review/SKILL.md`
- `.agents/skills/update-docs/SKILL.md`
- `.opencode/opencode.json`
- `.opencode/*`
- `.codex/*`

`target remove` updates config and lockfile metadata and does not delete user-owned target files.

Use `--dry-run` only when you want to preview the exact changes first.
