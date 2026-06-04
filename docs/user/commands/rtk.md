# rtk

Use `rtk` commands for native-first RTK planning.

```bash
mansafara rtk status
mansafara rtk enable --target opencode --global
mansafara rtk enable --target codex --global
mansafara rtk disable --target opencode --global
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--target` | Choose `opencode`, `codex`, or `both`. |
| `--global` | Describe global RTK setup intent. |

## Project Skill Alternative

```bash
mansafara add rtk --scope project --dry-run
```

This previews `.agents/skills/rtk-token-optimizer/SKILL.md`.

## Writes

RTK commands do not install RTK, run RTK init, or enable auto-rewrite unless native support is detected and a later phase explicitly supports it.
