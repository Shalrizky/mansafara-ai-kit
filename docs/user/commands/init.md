# init

Use `init` when you want Mansafara to initialize project setup. It has a real interactive path and an optional preview path.

## Interactive Setup Wizard

```bash
mansafara init
```

The wizard asks about:

- scope
- target
- new versus existing project, only when scope includes the current project
- token-saving preferences
- optional packs
- risky integration policy

When the selected setup includes packs, Mansafara installs those packs from their upstream source first. For GitHub skill packs this means running the matching `npx -y skills add <repo>` route into the project. If an upstream pack install fails, init aborts before writing Mansafara project files.

If you choose `global`, Mansafara skips project mode. Global setup writes user-level tool config for OpenCode and/or Codex, not project files.

If scope includes `project` and there is no `package.json`, Mansafara automatically treats the folder as a new project.

## Global Direct Setup

```bash
mansafara init --scope global --target opencode --yes
mansafara init --scope global --target codex --yes
mansafara init --scope global --target both --yes
```

Global setup writes only user-level tool config:

- `~/.config/opencode/opencode.json` for OpenCode
- `~/.codex/config.toml` for Codex
- `~/.codex/rules/default.rules` for conservative Codex defaults

It does not create `ai-stack.config.json`, `ai-stack.lock.json`, `AGENTS.md`, `.agents/`, `.opencode/`, or `.codex/` inside the current repository.

Use global setup when you want Mansafara defaults available across projects.

## New Project Direct Setup

```bash
mansafara init --new --target both --yes
mansafara init --new --target opencode --yes
mansafara init --new --target codex --yes
```

This is the direct non-interactive write path for an empty folder or pre-scaffold project.

## Optional Preview

```bash
mansafara init --dry-run
mansafara init --scope global --target both --dry-run
mansafara init --scope project --target both --dry-run
mansafara init --target opencode --dry-run
mansafara init --target codex --dry-run
mansafara init --new --dry-run --preset minimal
mansafara init --new --dry-run --preset recommended
mansafara init --new --dry-run --preset full
mansafara init --new --dry-run --profile company-profile
```

`--dry-run` previews generated files without writing. When scope is `both`, the output is split into project files and global tool config.

## Flags

| Flag | Meaning |
| --- | --- |
| `--dry-run` | Preview generated files and write nothing. |
| `--new` | Use new-project mode before app scaffolding exists. |
| `--yes` | Skip prompts and allow supported writes. |
| `--target` | Choose `opencode`, `codex`, or `both`. |
| `--scope` | Choose `project`, `global`, or `both`. `project` writes repo files, `global` writes user-level OpenCode/Codex config, and `both` does both. |
| `--profile` | Store profile metadata in `ai-stack.config.json`. |
| `--preset` | Choose `minimal`, `recommended`, or `full`. |
| `--force` | Re-initialize even if Mansafara config already exists. |

## Writes

Project init writes only project-local managed files:

- `AGENTS.md`
- `ai-stack.config.json`
- `ai-stack.lock.json`
- `.agents/skills/*`
- `.opencode/opencode.json`
- `.opencode/*`
- `.codex/*`

Global init writes only user-level OpenCode/Codex config listed above.

Base init does not scaffold apps, install app dependencies, run native init, generate hooks/plugins, or write MCP config. Pack selections may use upstream install commands such as `npx skills add`, Caveman install routes, RTK native install routes, or OpenCode plugin install routes.
