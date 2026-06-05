---
layout: home

hero:
  name: Mansafara AI Kit
  text: Safe setup for OpenCode + Codex
  tagline: One interactive CLI. Shared project skills in .agents/skills. RTK and Caveman token reducers. Nothing changes until you confirm the plan.
  actions:
    - theme: brand
      text: Quickstart
      link: /user/quickstart
    - theme: alt
      text: Commands
      link: /user/commands
    - theme: alt
      text: View on GitHub
      link: https://github.com/Shalrizky/mansafara-ai-kit

features:
  - title: Interactive by default
    details: mansa init scans your environment, detects existing setup, and asks before writing. Every duplicate gets a choice. No silent overwrites.
  - title: Shared skills, one source
    details: OpenCode and Codex both read skills from .agents/skills. Superpowers and Hallmark are installed from their real upstream repositories.
  - title: Token reducers, project or global
    details: RTK and Caveman can be configured per project or globally. Native installers run first, then Mansafara tracks the result in a lockfile.
  - title: Reversible and tracked
    details: Every generated file is recorded in mansa.lock.json with a checksum. Remove only deletes what Mansafara owns.
---

## What it does

Mansafara turns a fresh project into a working OpenCode and/or Codex setup:

```bash
mansa init
```

This walks you through:

1. **Environment scan** — node, npm, npx, git, opencode, codex, cargo, rtk
2. **Token reducers** — RTK and/or Caveman, with project/global/both scope
3. **AI targets** — OpenCode, Codex, or both
4. **Packs** — Superpowers and Hallmark, fetched from source
5. **Plan preview** — a summary of every create/update/skip
6. **Confirmation** — nothing is written until you say yes
7. **Apply** — native installers first, then tracked file writes

## The canonical layout

```txt
project/
├─ AGENTS.md              # managed block describes the setup
├─ mansa.config.json      # your intent
├─ mansa.lock.json        # every managed file + checksum
├─ opencode.json          # OpenCode config (root, with plugin entries)
├─ .opencode/             # agents, commands, plugins, tools
├─ .codex/                # config.toml, agents, plugins
└─ .agents/skills/        # shared skills for BOTH tools
```

See [Project structure](/user/structure) for the full tree.
