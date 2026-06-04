# Understand Anything

Understand Anything is a safe audit/project-understanding pack.

```bash
mansafara add understand-anything --as audit --scope project
```

Optional preview:

```bash
mansafara add understand-anything --as audit --scope project --dry-run
```

## Generated Skill

```txt
.agents/skills/understand-anything/SKILL.md
```

## Presets

The `recommended` and `full` new-project presets include Understand Anything.

```bash
mansafara init --new --target both --yes --preset recommended
```

Understand Anything does not enable hooks, plugins, installers, MCP config, or network behavior.
