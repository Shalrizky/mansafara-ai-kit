# mansa.config.json

Records user intent. Created/updated at the end of every successful `init` or `add`.

## Schema

```json
{
  "version": 1,
  "targets": ["opencode", "codex"],
  "packs": ["superpowers", "hallmark"],
  "tokenReducers": ["rtk", "caveman"],
  "skillRoot": ".agents/skills",
  "stateFiles": {
    "config": "mansa.config.json",
    "lock": "mansa.lock.json"
  },
  "installModes": {
    "rtk": "cargo-git-native-init",
    "caveman": "upstream-native-or-managed-project",
    "superpowers": "shared-agents-flat-skills",
    "hallmark": "shared-agents-ug-skill"
  },
  "options": {
    "overwriteUnmanaged": false,
    "writeToolLocalSkills": false,
    "useSymlinks": false
  }
}
```

## Fields

| Field | Purpose |
|---|---|
| `version` | Always `1` in v1 |
| `targets` | Which AI tools are configured: `opencode`, `codex`, or both |
| `packs` | Which packs are installed |
| `tokenReducers` | Which token reducers are enabled |
| `skillRoot` | Always `.agents/skills` in v1 |
| `stateFiles` | Names of the two state files |
| `installModes` | How each pack was installed (for doctor/remove) |
| `options` | Safety options (all false in v1) |

## Rules

- `overwriteUnmanaged: false` — never silently overwrite files not tracked in the lockfile
- `writeToolLocalSkills: false` — never write to `.opencode/skills/` or `.codex/skills/`
- `useSymlinks: false` — always copy, never symlink

## Validation

```bash
mansa doctor
```

Doctor checks that this file exists, is valid JSON, and `skillRoot` is `.agents/skills`.
