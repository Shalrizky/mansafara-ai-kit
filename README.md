# mansa AI Kit

mansa v1 is a safe setup CLI for OpenCode and Codex projects.

It writes project skills to `.agents/skills/`, records generated files in `mansa.lock.json`, stores intent in `mansa.config.json`, and keeps RTK/Caveman as approval-gated upstream integrations.

## Quickstart

```bash
mansa init --target both --packs superpowers,hallmark --dry-run
mansa init --target both --packs superpowers,hallmark --skip-token-reducer --yes
mansa doctor
mansa status
```

Fresh project setup creates shared skills for both tools. Superpowers skills are flat folders such as `.agents/skills/using-superpowers/SKILL.md`; Hallmark is `.agents/skills/hallmark/SKILL.md`.

## Safety

- `--dry-run` writes nothing and runs no installers.
- `--yes` never overwrites unmanaged conflicts.
- `remove` deletes only files recorded in `mansa.lock.json`.
- RTK and Caveman native commands are printed or planned, not silently run.

