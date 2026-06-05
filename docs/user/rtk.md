# RTK

[rtk-ai/rtk](https://github.com/rtk-ai/rtk) — Rust Token Killer. A command wrapper that compresses verbose tool output (git, pnpm, vitest, etc.) by up to 99%.

## How it works

RTK is a **command proxy**: instead of running `git status`, your AI tool runs `rtk git status` and gets a compressed result. Typical savings: 70% fewer tokens per session.

RTK is NOT a skill or plugin for OpenCode/Codex. It's a standalone binary that wraps shell commands.

## Installation via Mansafara

During `mansa init`, if you select RTK:

1. Mansafara checks if `rtk` binary exists and `rtk gain` works (verifies it's the real RTK, not the Rust Type Kit name collision)
2. If missing: checks for Cargo, then runs `cargo install --git https://github.com/rtk-ai/rtk`
3. If wrong binary: warns and offers reinstall
4. If Cargo missing: asks you to install Rust/Cargo first, or skip

After install, Mansafara runs `rtk init -g` to set up the global Claude Code hook.

## Why global-only

RTK is a **global tool by design**. The hook system writes to `~/.claude/` and only auto-rewrites commands inside Claude Code. Earlier versions of Mansafara offered a "project" scope that ran `rtk init` to write `./CLAUDE.md` — but that file is only read by Claude Code, so it added no value for OpenCode/Codex projects.

The current install always:

- Runs `rtk init -g` (global Claude Code hook)
- Tracks an AGENTS.md guidance block in the current project (so OpenCode/Codex know to call `rtk` explicitly for verbose commands)

## What gets installed globally

```bash
rtk init -g
```

Creates:
- `~/.claude/hooks/rtk-rewrite.sh`
- `~/.claude/RTK.md`
- Adds `@RTK.md` reference to `~/.claude/CLAUDE.md`

## For OpenCode / Codex

RTK has no native OpenCode/Codex plugin. In these tools, call `rtk` explicitly as a command wrapper:

```bash
rtk git status
rtk vitest
rtk pnpm list
```

Mansafara adds an `AGENTS.md` guidance block to remind your AI tool to use `rtk` for verbose commands.

## Verify

```bash
rtk --version
rtk gain
rtk init --show
rtk ls .
rtk git status
```

## Remove

```bash
mansa remove rtk
```

This:
- Removes the RTK AGENTS.md managed block
- Offers `cargo uninstall rtk` (with confirmation)
- For global: `rtk init -g --uninstall`

## Token savings

| Operation | Standard | RTK | Reduction |
|---|---|---|---|
| `vitest` | 102,199 chars | 377 chars | -99.6% |
| `git status` | 529 chars | 217 chars | -59% |
| `pnpm list` | ~8,000 tokens | ~2,400 | -70% |
| `pnpm outdated` | ~12,000 tokens | ~1,200 | -80-90% |

Typical 30-minute session: 150k tokens → 45k tokens (70% reduction).
