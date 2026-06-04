# caveman

Use `caveman` commands for passive/source-first Caveman planning.

```bash
mansafara caveman status
mansafara caveman enable --scope global
mansafara caveman disable --scope global
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--scope global` | Describe global passive/source-first setup intent. |

## Project Skill Alternative

```bash
mansafara add caveman --scope project
```

This writes `.agents/skills/caveman/SKILL.md` into the current project.

## Writes

`mansafara caveman ...` commands report or plan native/source-first setup. `mansafara add caveman --scope project` is the command that attempts Caveman's selected upstream install route.
