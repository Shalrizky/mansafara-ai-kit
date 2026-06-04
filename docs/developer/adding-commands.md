# Adding Commands

Commands use Commander and should be registered from `src/cli.ts`.

## Pattern

1. Add `src/commands/<name>.ts`.
2. Export a `create<Name>Plan` function for tests.
3. Export a `register<Name>Command` function.
4. Register it in `src/cli.ts`.
5. Add CLI registration and command behavior tests.

## Dry-Run Rules

Commands that can write should support preview mode first. Prefer `--dry-run`; add `--dry` only when the command plan calls for it.

Non-dry writes must go through `writeActions` and project-local path checks. Global writes, network downloads, hooks, plugins, MCP config, and native installers require later explicit implementation work.

## Output

Keep command output short and actionable:

- title
- key options
- previewed file actions or planned steps
- clear statement when no files were written
