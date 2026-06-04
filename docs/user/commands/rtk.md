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
mansafara add rtk --scope project
```

This writes `.agents/skills/rtk-token-optimizer/SKILL.md` into the current project.

## Writes

`mansafara rtk ...` commands report or plan native setup. `mansafara add rtk --scope project` is the command that attempts the configured upstream install route.

On macOS, the configured upstream install route is `brew install rtk`.
