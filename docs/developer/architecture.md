# Architecture

Mansafara is a TypeScript CLI for safe AI coding-agent setup. The runtime entrypoint is `src/cli.ts`, which registers command groups from `src/commands/*`.

## Command Flow

```txt
CLI command
  -> command plan builder
  -> config, audit, registry, or adapter helpers
  -> write actions
  -> preview or writer
  -> lockfile when writes are managed
```

Most commands expose a plan builder for tests. The CLI action should be a thin wrapper that prints the plan or calls the writer.

## Config And Lockfile

`ai-stack.config.json` stores project choices:

- targets
- active target
- scope
- project mode
- profile
- packs
- docs targets
- adapter flags

`ai-stack.lock.json` stores managed file entries and checksums. Any project-local generated file should be represented in the lockfile when a command writes it.

## Writer And Managed Blocks

`core/writer.ts` is the project-local write boundary. It resolves paths through `resolveInsideRoot`, previews create/update/unchanged actions, and writes only through explicit write paths.

`core/managed-block.ts` creates Mansafara-owned sections for files such as `AGENTS.md`, so future updates can target only managed content.

## Adapters

Adapters generate target-specific write actions:

- Shared adapter: `AGENTS.md` managed content and shared skills.
- OpenCode adapter: `.opencode/opencode.json`, agents, and commands.
- Codex adapter: `.codex/config.toml`, agents, and conservative rules.

Adapters do not enable hooks, plugins, installers, MCP config, or network actions.

## Audit And Composer

The audit engine detects project signals and creates recommendations. The hybrid composer combines:

- audit recommendations
- enabled project packs
- active target adapters
- generated skills
- lockfile previews

`audit --apply` is preview-only even though it builds a real composition plan.
