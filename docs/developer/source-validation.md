# Source Validation

How Mansafara fetches and validates upstream pack content.

## Source lock

`src/source-lock.json` pins the upstream repo and ref for each pack:

```json
{
  "rtk": {
    "repo": "rtk-ai/rtk",
    "ref": "develop",
    "installMode": "cargo-install-git",
    "requiredProof": ["rtk gain"]
  },
  "caveman": {
    "repo": "JuliusBrussee/caveman",
    "ref": "main",
    "installMode": "native-installer-or-managed-project",
    "requiredProof": ["node bin/install.js --list"]
  },
  "superpowers": {
    "repo": "obra/superpowers",
    "ref": "main",
    "sourcePath": "skills",
    "installMode": "shared-agents-flat-skills"
  },
  "hallmark": {
    "repo": "nutlope/hallmark",
    "ref": "main",
    "sourcePath": "skills/hallmark",
    "installMode": "shared-agents-ug-skill"
  }
}
```

For stable releases, pin `ref` to a tag or commit. For dev mode, `main`/`develop` is allowed but `doctor` reports the source as unpinned.

## Fetch + cache

`src/core/source-fetch.ts` clones the repo (shallow, single-branch) into a user-level cache:

```txt
~/.mansa/sources/<repo-slug>/<ref>/
```

- Cache is reused if fresh (default: 1 hour)
- `--refresh` forces a re-fetch
- Branch clone falls back to full clone + checkout for commit SHAs
- The cache is **never** placed inside the project

## Validation steps

For source-copy packs (Superpowers, Hallmark):

1. Resolve repo/ref from source-lock
2. Fetch/copy source into cache
3. Verify the expected `sourcePath` exists
4. Read every `SKILL.md`
5. Only copy allowed subpaths: `SKILL.md`, `references/`, `assets/`, `scripts/`
6. Reject path traversal (`..`)
7. Reject symlinks by default
8. Build the write plan
9. Apply only after dry-run + conflict handling

## Offline fallback

If the fetch fails (no network, bad ref), the pack falls back to a minimal bundled template and warns:

```txt
<!-- Source fetch failed: <reason>. Run `mansa add <pack> --refresh` to update from upstream. -->
```

This keeps `mansa init` working offline, but the content is a placeholder until you re-fetch.

## Path safety

`src/core/paths.ts` enforces that every write target resolves inside the project root. Any `..` segment, `~` prefix, or absolute path outside the root throws before any write.
