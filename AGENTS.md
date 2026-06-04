# Mansafara AI Kit Agent Guide

Mansafara AI Kit is a CLI orchestrator for AI coding-agent setup. It prepares safe, reviewable setup for OpenCode, Codex, shared skills, RTK, Caveman, and related packs.

## Current Surface

- CLI bootstrap, `doctor`, `init`, `audit`, `add`, `remove`, `target`, `switch`, `docs`, and `sync` are implemented.
- Project setup writes managed repo files such as `AGENTS.md`, `ai-stack.config.json`, `ai-stack.lock.json`, `.agents/skills/*`, `.opencode/*`, and `.codex/*`.
- Global init writes user-level tool config for OpenCode and Codex when explicitly requested with `--scope global --yes`.
- `audit --apply`, `docs`, and `sync` remain preview-oriented.

## Safety Rules

- Prefer native upstream behavior before adding wrappers.
- Keep setup safe by default and ask before risky executable behavior.
- Do not add hooks, plugins, MCP config writes, global installers, native init, app scaffolding, or network downloads unless a command explicitly owns that behavior.
- RTK and Caveman stay native/source-first; do not reimplement their engines.
- CodeGraph remains metadata-only until MCP config generation is intentionally designed.

## Expected Commands

```bash
pnpm dev doctor
pnpm dev init --scope global --target both --dry-run
pnpm dev init --new --target both --yes
pnpm dev audit --apply
pnpm typecheck
pnpm test:run
pnpm build
pnpm docs:build
```

<!-- mansafara:start hallmark -->
## Hallmark

Route UI quality and design review tasks through Hallmark skill (Nutlope/hallmark) via Designer agent.

Source: https://github.com/Nutlope/hallmark
<!-- mansafara:end hallmark -->

<!-- mansafara:start superpowers -->
## Superpowers

Route planning and methodology tasks through Superpowers skill (obra/superpowers) via Brainstorm and Engineer agents.

Source: https://github.com/obra/superpowers
<!-- mansafara:end superpowers -->

<!-- mansafara:start taste-skill -->
## Taste Skill

Route product quality and taste assessment through Taste Skill (Leonxlnx/taste-skill) via Designer agent.

Source: https://github.com/Leonxlnx/taste-skill
<!-- mansafara:end taste-skill -->

<!-- mansafara:start caveman -->
## Caveman

Caveman provides token-efficient response style. Use upstream skill from JuliusBrussee/caveman.

Source: https://github.com/JuliusBrussee/caveman
<!-- mansafara:end caveman -->

<!-- mansafara:start rtk -->
## Rtk

RTK provides token-saving via native binary integration. Do not reimplement RTK rewrite logic.

Source: https://github.com/rtk-ai/rtk
<!-- mansafara:end rtk -->

<!-- mansafara:start understand-anything -->
## Understand Anything

Route research and project understanding through Understand Anything (Lum1104/Understand-Anything) via Research Auditor agent.

Source: https://github.com/Lum1104/Understand-Anything
<!-- mansafara:end understand-anything -->
