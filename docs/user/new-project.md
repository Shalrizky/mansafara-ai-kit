# New Project Mode

New project mode prepares Mansafara setup before the real application is scaffolded.

Choose this path when the user wants Mansafara first, before the app exists. Mansafara writes AI setup only; it does not run `pnpm create`, scaffold a framework, or install app dependencies.

If the app already exists, use [Existing Project Audit Mode](/user/existing-project) instead.

## Real Setup

```bash
mansafara init --new --target both --yes
mansafara init --new --target opencode --yes
mansafara init --new --target codex --yes
```

This writes the AI setup into the current folder, including `AGENTS.md`.

## Optional Preview

```bash
mansafara init --new --dry-run
mansafara init --new --dry-run --preset minimal
mansafara init --new --dry-run --preset recommended
mansafara init --new --dry-run --preset full
```

Dry-run mode previews generated files and writes nothing.

## Presets

- `minimal`: shared baseline skills plus target config stubs.
- `recommended`: full target adapters plus safe baseline packs.
- `full`: recommended plus additional safe project-scope packs.

CodeGraph is excluded from full preset writes because MCP config generation is deferred.

## Target Choice

New project mode can target OpenCode, Codex, or both:

```bash
mansafara init --new --target both --yes
mansafara init --new --target opencode --yes
mansafara init --new --target codex --yes
```

Choose `both` when the team may use either tool. Choose one target when the project has a fixed agent tool.

## What It Writes

`init --new --yes` writes only safe project-local Mansafara files through the writer and lockfile layer:

- `AGENTS.md`
- `ai-stack.config.json`
- `ai-stack.lock.json`
- `.agents/skills/*`
- `.opencode/opencode.json`
- `.opencode/*`
- `.codex/*`

It does not scaffold an app, install packages, patch global files, or call the network.

## Profiles

```bash
mansafara init --new --dry-run --profile company-profile
```

Profiles are stored as metadata in `ai-stack.config.json`.
