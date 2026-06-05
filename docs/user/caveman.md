# Caveman

[JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) — token-reduction style integration for AI coding agents. Makes your AI talk less, think more.

## How it works

Caveman installs per-agent plugins, hooks, and rule files that activate a terse communication mode. When active, your AI agent uses fewer tokens for explanations while maintaining accuracy.

## Installation via Mansafara

During `mansa init`, if you select Caveman:

1. Mansafara detects existing Caveman installations
2. Reports what's already installed (so you don't reinstall)
3. Runs the upstream native installer for your selected targets

## Why global-only

Caveman is a **global tool by design**. Per upstream INSTALL.md, the OpenCode plugin always installs to `~/.config/opencode/plugins/caveman/` regardless of any scope flag — the `--with-init` "project" flag only writes additional rule files alongside the global install, and on Windows it has known bugs.

Mansafara therefore installs Caveman globally with `--minimal`:

```bash
npx -y github:JuliusBrussee/caveman -- --minimal --only opencode
npx skills add JuliusBrussee/caveman -a codex
```

The AGENTS.md guidance block is always tracked in the current project so your AI tool knows Caveman is available.

## Per-tool install commands

| Target | Command |
|---|---|
| OpenCode | `npx -y github:JuliusBrussee/caveman -- --minimal --only opencode` |
| Codex | `npx skills add JuliusBrussee/caveman -a codex` |

`--minimal` installs the plugin only (no Claude Code hooks, no MCP shrink, no per-repo rules). This avoids the upstream packaging bug that breaks the default install on Windows.

## Detection

Mansafara checks these locations before installing:

| Location | Meaning |
|---|---|
| `~/.config/opencode/plugins/caveman/` | OpenCode global |
| `.opencode/plugins/caveman/` | OpenCode project |
| `~/.codex/skills/caveman/` | Codex global |
| `.agents/skills/caveman/` | Codex project |

If Caveman is already detected, Mansafara reports it and offers to skip.

## Global install writes to

- `~/.config/opencode/plugins/caveman/` (plugin)
- `~/.config/opencode/commands/caveman*.md` (commands)
- `~/.config/opencode/skills/caveman/` (if applicable)

## Project install writes to

- `.opencode/AGENTS.md` (rule file via `--with-init`)
- `AGENTS.md` (Mansafara managed block)

## AGENTS.md guidance

Mansafara adds a managed block:

```md
<!-- mansafara:caveman:start -->
### Caveman Guidance

Caveman is an upstream native/token-reduction style integration.
Use its official installer or skill commands only after explicit
approval; do not reimplement Caveman behavior.
<!-- mansafara:caveman:end -->
```

## Verify

```bash
# Check if installed
npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode
npx -y github:JuliusBrussee/caveman -- --list

# In a session
opencode run --print-logs "/caveman"
```

## Remove

```bash
mansa remove caveman
```

This:
- Removes the Caveman AGENTS.md managed block
- Runs `npx -y github:JuliusBrussee/caveman -- --uninstall` (with confirmation)

For Codex skills installed via the skills CLI:
```bash
npx skills remove caveman
```

## Known issues (Windows)

The upstream Caveman installer has bugs on Windows with paths containing spaces (e.g., `C:\Program Files\`). If installation fails, Mansafara prompts you to skip and continue. The project files (skills, AGENTS.md, etc.) are still written regardless.

Workaround: install Caveman manually from a cloned repo:
```bash
git clone https://github.com/JuliusBrussee/caveman.git
cd caveman
node bin/install.js --only opencode
```
