# Flags Reference

This page explains the flags that users see most often in Mansafara. The main thing to know is that `--dry-run` is optional preview mode, not the only way to use the product.

## `--dry-run`

Preview generated actions without writing files.

Used by:

- `init`
- `add`
- `remove`
- `target`
- `switch`
- `docs`
- `sync`

## `--dry`

Short alias for preview mode.

Used by:

- `docs`
- `sync`

Use this when you want to see the exact folder/file plan first. It is a test/preview flag, not the normal required path.

## `--new`

Switch `init` into new-project mode.

```bash
mansafara init --new --target both --yes
```

Use this when the real project app has not been scaffolded yet.

`--new` is for project setup. It is not needed for `--scope global`.

## `--yes`

Explicitly allow a supported write path.

```bash
mansafara init --new --yes
```

This does not mean "force everything." It only enables the write behavior that command already supports.

## `--target`

Choose the AI target:

- `opencode`
- `codex`
- `both`

Used by:

- `init`
- `rtk enable`

## `--scope`

Choose where a pack or setup applies:

- `project`
- `global`
- `both`

Used by:

- `init`
- `add`
- `caveman enable`

Important: many global actions are still preview-only.

For `init`, global setup is real when combined with `--yes`:

```bash
mansafara init --scope global --target both --yes
```

That writes user-level tool config under `~/.config/opencode/` and `~/.codex/`.

For `add`, global pack behavior depends on the upstream pack installer. If upstream install fails, Mansafara does not register the pack in the current project.

## `--profile`

Store named new-project metadata in config.

```bash
mansafara init --new --dry-run --profile company-profile
```

## `--preset`

Choose a new-project bundle:

- `minimal`
- `recommended`
- `full`

## `--json`

Return machine-readable output.

Used by:

- `audit`

## `--apply`

Show the composed apply preview for audit results.

```bash
mansafara audit --apply
```

Important: this is still preview-only.

## What Is Not Implemented Yet

These are common assumptions that are **not** true yet:

- `pnpm init mansa`
- automatic global RTK/Caveman installation
- automatic plugin generation for OpenCode or Codex
- automatic docs rewrite
