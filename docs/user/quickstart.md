# Quickstart

Mansafara is a safe setup CLI: it scans first, asks before writing, and tracks every file it creates.

## Install

The CLI ships as `@mansafara/ai-kit`. Two binaries are exposed: `mansa` (primary) and `mansafara` (alias).

```bash
# Once published
npm install -g @mansafara/ai-kit

# Or run directly with npx
npx @mansafara/ai-kit init
```

Local development from this repo:

```bash
pnpm install
pnpm build
node dist/cli.js --help
```

## First run

```bash
mansa init
```

You will see, in order:

1. The Mansafara banner
2. An environment scan (node, npm, npx, git, opencode, codex, cargo, rtk)
3. Existing-setup detection (with a "Continue / Validate / Skip / Cancel" prompt if a previous run is found)
4. **Token reducer prompt** — RTK only, Caveman only, both, or skip
5. **Scope prompt** for each selected reducer — project, global, or both
6. **Target prompt** — OpenCode, Codex, or both
7. **Pack prompt** — Superpowers, Hallmark
8. A spinner while sources are fetched
9. A compact plan summary: `Plan: 139 create, 1 update, 0 skip, 2 native command(s)`
10. **Confirm** to apply
11. Native installers run first (with their own confirmation prompt)
12. File writes stream live: `CREATE`, `UPDATE`, `SKIP`, or `DELETE`
13. Final summary including project root and any backups

Nothing is changed until step 10.

## Non-interactive

```bash
mansa init \
  --target both \
  --packs superpowers,hallmark \
  --token-reducers rtk,caveman \
  --rtk-scope project \
  --caveman-scope project \
  --yes
```

`--yes` chooses safe defaults for every prompt. Unmanaged conflicts still block the run unless `--force` is passed.

## Dry run

```bash
mansa init --dry-run
```

Runs detection, validation, source fetch, and plan generation. Writes nothing. Runs no installers.

## Verify

```bash
mansa doctor    # validate setup
mansa status    # show current state
mansa list      # show supported targets / packs / scopes
```

## Add or remove later

```bash
mansa add hallmark --target opencode
mansa add caveman --target opencode --caveman-scope project
mansa remove superpowers
mansa remove rtk            # also offers cargo uninstall rtk
```

See [Commands](/user/commands) for the full reference.
