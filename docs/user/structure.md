# Project Structure

After `mansa init --target both --packs superpowers,hallmark`:

```txt
project/
├─ AGENTS.md                  # managed block + your own content
├─ mansa.config.json          # user intent (targets, packs, reducers)
├─ mansa.lock.json            # every managed file with sha256
├─ opencode.json              # OpenCode config at project root
│
├─ .opencode/                 # OpenCode local extensions
│  ├─ agents/
│  │  └─ example-agent.md
│  ├─ commands/
│  │  └─ example-command.md
│  ├─ plugins/
│  │  └─ example-plugin.ts
│  ├─ tools/
│  │  └─ example-tool.ts
│  └─ package.json
│
├─ .codex/                    # Codex project config
│  ├─ config.toml
│  ├─ agents/
│  │  └─ example-agent.toml
│  └─ plugins/
│     └─ example/
│        └─ .codex-plugin/
│           └─ plugin.json
│
└─ .agents/                   # SHARED skills for both tools
   └─ skills/
      ├─ brainstorming/
      │  ├─ SKILL.md
      │  └─ scripts/
      ├─ dispatching-parallel-agents/
      │  └─ SKILL.md
      ├─ executing-plans/
      │  └─ SKILL.md
      ├─ finishing-a-development-branch/
      │  └─ SKILL.md
      ├─ receiving-code-review/
      │  └─ SKILL.md
      ├─ requesting-code-review/
      │  └─ SKILL.md
      ├─ subagent-driven-development/
      │  └─ SKILL.md
      ├─ systematic-debugging/
      │  └─ SKILL.md
      ├─ test-driven-development/
      │  └─ SKILL.md
      ├─ using-git-worktrees/
      │  └─ SKILL.md
      ├─ using-superpowers/
      │  ├─ SKILL.md
      │  └─ references/
      ├─ verification-before-completion/
      │  └─ SKILL.md
      ├─ writing-plans/
      │  └─ SKILL.md
      ├─ writing-skills/
      │  └─ SKILL.md
      └─ hallmark/
         ├─ SKILL.md
         └─ references/
            ├─ anti-patterns.md
            ├─ color.md
            ├─ components/
            ├─ genres/
            ├─ macrostructures/
            ├─ themes/
            └─ ...
```

## Key rules

- `opencode.json` lives at project root (not inside `.opencode/`). OpenCode reads it from there.
- `.opencode/` contains agents, commands, plugins, tools, and package.json.
- `.agents/skills/` is the canonical shared skill root for both OpenCode and Codex.
- Superpowers skills are flat folders (not nested under a `superpowers/` parent).
- Hallmark is one skill folder with a `references/` subfolder.
- No skills are written to `.opencode/skills/` or `.codex/skills/` by default.
- RTK and Caveman do NOT live in `.agents/skills/`. They are native upstream tools.

## State files

| File | Purpose |
|---|---|
| `mansa.config.json` | Records user intent: targets, packs, token reducers, options |
| `mansa.lock.json` | Records every managed file path + sha256, pack sources, managed blocks |

Remove commands only delete files listed in `mansa.lock.json`.

## Source cache

Mansafara caches upstream repos at `~/.mansa/sources/`. This is never inside the project. The cache is refreshed every hour or when `--refresh` is passed.
