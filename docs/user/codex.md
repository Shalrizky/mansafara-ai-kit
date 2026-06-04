# Codex Guide

Mansafara can generate conservative Codex project setup in the current repository.

Mansafara does not replace Codex. For upstream Codex behavior, use the official OpenAI/OpenAI-maintained docs:

- [Codex CLI repository](https://github.com/openai/codex)
- [Codex CLI getting started](https://github.com/openai/codex/blob/main/docs/getting-started.md)
- [AGENTS.md behavior](https://github.com/openai/codex/blob/main/docs/agents_md.md)
- [OpenAI Codex help center](https://help.openai.com/en/articles/11096431)

## Real Setup

```bash
mansafara init --new --target codex --yes
mansafara target add codex
```

Expected Codex files include:

- `.codex/config.toml`
- `.codex/agents/brainstorm.toml`
- `.codex/agents/engineer.toml`
- `.codex/agents/designer.toml`
- `.codex/agents/research-auditor.toml`
- `.codex/rules/default.rules`

Codex hooks and plugins are disabled by default. The generated default rules ask before native tools, hooks, plugins, MCP config, or network downloads.

## Global Codex Setup

```bash
mansafara init --scope global --target codex --yes
```

This writes:

```txt
~/.codex/config.toml
~/.codex/rules/default.rules
```

It does not create `.codex/` in the current project. Use this when you want conservative Codex defaults available across projects.

## Optional Preview

```bash
mansafara init --dry-run --target codex
mansafara target add codex --dry-run
```

## Add Codex Setup With Mansafara

For a new project:

```bash
mansafara init --new --target codex --yes
```

For an existing project:

```bash
mansafara target add codex
mansafara add understand-anything --scope project
```

## Codex Plugins

Mansafara does not generate Codex plugins yet. Codex plugin behavior belongs to Codex itself, not Mansafara.

If a user wants to add or enable Codex plugins, follow current official Codex documentation from OpenAI/OpenAI-maintained sources. Start with the [Codex CLI repository](https://github.com/openai/codex) and the linked Codex documentation there.

Mansafara intentionally keeps Codex plugin generation disabled because plugins can introduce external capabilities, MCP dependencies, marketplace state, or executable behavior.
