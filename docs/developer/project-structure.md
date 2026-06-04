# Project Structure

The repository follows the structure in `dev-plan/PLAN-mansafara-final.md`.

## Source Folders

- `src/commands/`: Commander command groups and exported plan builders.
- `src/core/`: config, lockfile, writer, registry, security, context, planning, and normalization helpers.
- `src/packs/`: one module per planned pack plus `index.ts`.
- `src/adapters/`: shared, OpenCode, and Codex generated file adapters.
- `src/audit/`: project detection and recommendation logic.
- `src/compose/`: capability graph, conflict resolution, routing rules, generated skills, and policy compiler.
- `src/init/`: new-project profile and preset planning.
- `src/utils/`: logging and small utilities.

## Tests

Tests live in `tests/` and should stay close to behavior:

- command registration and command plan tests
- writer and lockfile tests
- adapter tests
- audit fixture tests
- pack and registry tests
- docs coverage tests

Use fixtures under `tests/fixtures/` for project detection cases.

## Templates

Generated template content is currently inline in TypeScript modules. Physical `src/templates/*` files are deferred until the content grows enough to justify moving it.
