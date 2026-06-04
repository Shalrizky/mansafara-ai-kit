# Caveman

Caveman is represented as a passive/source-first pack.

| Field | Value |
| --- | --- |
| Pack name | `caveman` |
| Default scope | global |
| Type | native source skill |
| Risk | safe |

## Native/Source Planning Commands

```bash
mansafara caveman status
mansafara caveman enable --scope global
```

These commands describe passive setup. They do not patch global AGENTS files or install source files.

## Project Passive Skill

```bash
mansafara add caveman --scope project --dry-run
```

This previews `.agents/skills/caveman/SKILL.md`.

Mansafara does not reimplement Caveman logic.
