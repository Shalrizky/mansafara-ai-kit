# Architecture

Mansafara v1 is a safe, transactional setup CLI built around an `OperationPlan` pipeline.

## Pipeline

Every write command follows this sequence:

```txt
parse args → detect project → scan environment → load existing config/lock
→ build desired state → detect conflicts → resolve (prompts or defaults)
→ build change plan → preview → confirm → execute → validate → summary
```

No file is written before confirmation.

## Source layout

```txt
src/
├─ cli.ts                    # entry point, command registration
├─ commands/                 # one file per command
│  ├─ init.ts
│  ├─ add.ts
│  ├─ remove.ts
│  ├─ doctor.ts
│  ├─ status.ts
│  ├─ list.ts
│  ├─ rtk.ts
│  └─ caveman.ts
├─ core/                     # shared primitives
│  ├─ cli-options.ts         # common flag types
│  ├─ config.ts              # mansa.config.json read/write
│  ├─ detect.ts              # environment + existing-setup scan
│  ├─ hash.ts                # sha256
│  ├─ lockfile.ts            # mansa.lock.json read/write/build
│  ├─ managed-block.ts       # AGENTS.md block updater
│  ├─ native.ts              # native command executor (cargo, npx)
│  ├─ operations.ts          # transaction: preview/apply/rollback
│  ├─ paths.ts               # resolve + path-traversal guard
│  ├─ planner.ts             # sync + async plan builders
│  ├─ prompts.ts             # interactive prompts (@clack/prompts)
│  ├─ reducer-detect.ts      # RTK + Caveman detection matrix
│  ├─ source-fetch.ts        # git clone cache for upstream repos
│  ├─ source-lock.ts         # reads src/source-lock.json
│  └─ types.ts               # shared TypeScript types
├─ adapters/                 # target-specific file generators
│  ├─ codex.ts
│  ├─ opencode.ts
│  └─ shared.ts              # AGENTS.md managed block
├─ packs/                    # pack-specific logic
│  ├─ index.ts
│  ├─ rtk.ts
│  ├─ caveman.ts
│  ├─ superpowers.ts
│  └─ hallmark.ts
├─ utils/
│  └─ logger.ts              # colored output + banner
└─ source-lock.json          # pinned upstream repo refs
```

## Key concepts

### OperationPlan

A plan contains a `MansaConfig` + an array of `Operation[]`. Operations are:
- `writeFile` — create or overwrite a managed file
- `patchManagedBlock` — update only the Mansafara block inside an existing file
- `deleteFile` — remove a lockfile-owned file (checksum verified)
- `nativeCommand` — run an external installer (requires approval)

### Transaction

`applyOperationPlan` runs in two phases:
1. **Phase 1**: Native commands (installers) run first with approval gates
2. **Phase 2**: File writes with rollback on failure

If any write fails, all previously written files in the current transaction are restored from their backup.

### Deduplication

Operations are deduped by path. The last operation for a given path wins. This means pack-specific writes (e.g., Superpowers adding to `opencode.json`) take precedence over generic adapter writes.

### Conflict resolution

- **Managed file** (in lockfile): auto-update allowed
- **Unmanaged file** (not in lockfile): prompt skip/backup-replace/cancel
- **opencode.json**: always merged (preserves user keys, appends plugins)
