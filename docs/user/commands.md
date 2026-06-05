# Commands

## `mansa init`

Full interactive project setup. Detects existing state, prompts for targets/packs/reducers, fetches sources, previews changes, and applies after confirmation.

```bash
mansa init
mansa init --target opencode --packs superpowers,hallmark
mansa init --target both --skip-token-reducer --yes
mansa init --dry-run
```

## `mansa add <pack...>`

Add one or more packs to an existing project. Fetches from source, writes files, patches lockfile.

```bash
mansa add hallmark --target opencode
mansa add superpowers --target both
mansa add caveman --target opencode
mansa add rtk
```

## `mansa remove <pack...>`

Remove pack files owned by the lockfile. For RTK/Caveman, also offers native uninstall.

```bash
mansa remove hallmark
mansa remove superpowers
mansa remove rtk           # prompts cargo uninstall rtk
mansa remove caveman       # prompts upstream --uninstall
```

## `mansa doctor`

Validate the current setup without writing anything. Checks state files, forbidden paths, checksums, managed blocks, target configs, and skill frontmatter.

```bash
mansa doctor
mansa doctor --show-proof
```

## `mansa status`

Show current project state: targets, packs, token reducers, managed file count.

```bash
mansa status
mansa status --json
```

## `mansa list`

Print supported targets, packs, token reducers, and scopes.

```bash
mansa list
mansa list --json
```

## `mansa rtk doctor`

Check RTK binary presence and `rtk gain` proof.

## `mansa rtk proof`

Print RTK proof commands without running anything.

## `mansa caveman proof`

Print Caveman proof commands without running anything.
