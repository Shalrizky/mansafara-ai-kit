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
mansafara add caveman --scope project --dry-run
```

This previews `.agents/skills/caveman/SKILL.md`.

## Writes

Caveman commands do not patch global or project AGENTS files and do not install Caveman source files in this phase.
