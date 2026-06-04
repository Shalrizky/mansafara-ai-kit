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
mansafara add caveman --scope project
```

This tries Caveman's selected upstream install route. If install succeeds, Mansafara writes `.agents/skills/caveman/SKILL.md` when needed. If install fails, Mansafara aborts without registering the pack.

## Upstream Install Route

Caveman's official install guide has agent-specific routes for tools such as OpenCode, Codex CLI, Cursor, and others. Mansafara uses the selected OpenCode or Codex route when `add caveman` is run for that target.

Read the official matrix here:

- [Caveman INSTALL.md](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md)

Mansafara does not reimplement Caveman logic.
