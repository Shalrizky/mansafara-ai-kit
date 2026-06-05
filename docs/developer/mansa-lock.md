# mansa.lock.json

Records the actual state of every managed file. Created last in the transaction, only after all writes succeed.

## Schema

```json
{
  "version": 1,
  "generatedAt": "2026-06-05T05:29:14.425Z",
  "projectRoot": "/path/to/project",
  "skillRoot": ".agents/skills",
  "targets": {
    "opencode": {
      "enabled": true,
      "files": [
        { "path": "opencode.json", "managed": "file", "sha256": "..." },
        { "path": ".opencode/package.json", "managed": "file", "sha256": "..." }
      ]
    },
    "codex": {
      "enabled": true,
      "files": [
        { "path": ".codex/config.toml", "managed": "file", "sha256": "..." }
      ]
    }
  },
  "packs": {
    "superpowers": {
      "source": { "repo": "obra/superpowers", "ref": "main", "sourcePath": "skills", "mode": "shared-agents-flat-skills" },
      "skills": ["brainstorming", "using-superpowers", "writing-plans", "..."],
      "files": [
        { "path": ".agents/skills/brainstorming/SKILL.md", "managed": "file", "sha256": "..." }
      ]
    },
    "hallmark": {
      "source": { "repo": "nutlope/hallmark", "ref": "main", "sourcePath": "skills/hallmark", "mode": "shared-agents-ug-skill" },
      "files": [
        { "path": ".agents/skills/hallmark/SKILL.md", "managed": "file", "sha256": "..." }
      ]
    }
  },
  "tokenReducers": {
    "rtk": { "enabled": true, "scope": ["project"], "proofCommands": ["rtk --version", "rtk gain"] },
    "caveman": { "enabled": true, "scope": ["project"], "proofCommands": ["npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode"] }
  },
  "managedBlocks": [
    { "path": "AGENTS.md", "start": "<!-- mansafara:start project-base -->", "end": "<!-- mansafara:end project-base -->", "sha256": "..." }
  ]
}
```

## How it's used

| Command | Uses lockfile for |
|---|---|
| `mansa remove` | Determines which files to delete (only lockfile-owned) |
| `mansa doctor` | Verifies checksums match, files exist, blocks present |
| `mansa init` (rerun) | Detects managed files for idempotent skip/update |
| `mansa status` | Reports file counts, pack details, scopes |

## Ownership states

| State | Meaning | Allowed action |
|---|---|---|
| missing | File does not exist | create |
| managed-clean | Exists, checksum matches | update |
| managed-modified | Exists, checksum differs | prompt user |
| unmanaged | Exists, not in lock | prompt user |

## Rules

- Written **last** in the transaction, only after all other writes succeed
- If any write fails, the lockfile is NOT updated (rollback)
- `remove` deletes only files listed here
- Checksums are verified before destructive operations
