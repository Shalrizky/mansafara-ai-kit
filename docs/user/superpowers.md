# Superpowers

[obra/superpowers](https://github.com/obra/superpowers) — agentic skills framework for planning, TDD, debugging, and collaboration workflows.

## How Mansafara installs it

Two things happen when you select Superpowers:

**1. Real upstream skills are copied into `.agents/skills/`**

Mansafara fetches the source repo and copies each skill folder flat:

```txt
.agents/skills/brainstorming/SKILL.md
.agents/skills/dispatching-parallel-agents/SKILL.md
.agents/skills/executing-plans/SKILL.md
.agents/skills/finishing-a-development-branch/SKILL.md
.agents/skills/receiving-code-review/SKILL.md
.agents/skills/requesting-code-review/SKILL.md
.agents/skills/subagent-driven-development/SKILL.md
.agents/skills/systematic-debugging/SKILL.md
.agents/skills/test-driven-development/SKILL.md
.agents/skills/using-git-worktrees/SKILL.md
.agents/skills/using-superpowers/SKILL.md
.agents/skills/verification-before-completion/SKILL.md
.agents/skills/writing-plans/SKILL.md
.agents/skills/writing-skills/SKILL.md
```

Folders that contain `references/`, `scripts/`, or `assets/` get those copied too.

**2. The OpenCode plugin entry is added to `opencode.json`**

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]
}
```

This is the official Superpowers install path for OpenCode (per [upstream README](https://github.com/obra/superpowers/blob/main/.opencode/INSTALL.md)). OpenCode auto-installs the plugin via Bun at startup and registers all skills.

## Why both?

- The shared `.agents/skills/` copies make the skills visible to **Codex** and any tool that reads repository skills.
- The `opencode.json` plugin entry gives **OpenCode** the native plugin lifecycle (updates, registration, native skill loader).

## Use

```bash
mansa add superpowers --target both
```

Then in your AI tool:

```
Tell me about your superpowers
use skill tool to load brainstorming
```

## Verify

```bash
test -f .agents/skills/using-superpowers/SKILL.md
test -f .agents/skills/brainstorming/SKILL.md

# Runtime
opencode run --print-logs "Tell me about your superpowers"
codex exec --cd . "List project skills you can see. Do not edit files."
```

## Remove

```bash
mansa remove superpowers
```

This deletes only the skill files Mansafara wrote (tracked in `mansa.lock.json`). Your `opencode.json` plugin entry is preserved unless the lockfile records that Mansafara added it.
