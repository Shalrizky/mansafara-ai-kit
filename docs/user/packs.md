# Packs Overview

Packs are reusable capabilities that Mansafara can represent in config, lockfiles, generated skills, and target adapters.

## Pack Types

| Type | Meaning |
| --- | --- |
| `skill` | Can generate safe `.agents/skills/<pack>/SKILL.md` files. |
| `audit-tool` | A safe project-understanding skill style. |
| `native-source-skill` | Native/source-first behavior with safe fallback skills. |
| `native-integration` | Native-first integration metadata; no installer in this phase. |
| `mcp-tool` | Metadata only in this phase; no MCP config generation. |

## Current Packs

- [RTK](/user/packs/rtk)
- [Caveman](/user/packs/caveman)
- [Hallmark](/user/packs/hallmark)
- [Taste Skill](/user/packs/taste-skill)
- [Superpowers](/user/packs/superpowers)
- [ECC](/user/packs/ecc)
- [CodeGraph](/user/packs/codegraph)
- [Understand Anything](/user/packs/understand-anything)

## How Packs Become Skills

Project-scope skill packs generate files under `.agents/skills/<pack>/SKILL.md`.

```bash
mansafara add hallmark --scope project --dry-run
mansafara add taste-skill --scope project --dry-run
mansafara add understand-anything --scope project --dry-run
```

Dry-run previews the files. Supported project-scope add commands can write config, lockfile, and safe skill files when run without `--dry-run`.

Global-scope native setup is different. Global RTK and Caveman commands describe native/source-first setup, but they do not install tools or patch global files in this phase.

## Current Generated Skill List

| Skill | Source | Path |
| --- | --- | --- |
| Code Review | shared adapter | `.agents/skills/code-review/SKILL.md` |
| Update Docs | shared adapter | `.agents/skills/update-docs/SKILL.md` |
| RTK Token Optimizer | project-scope RTK fallback | `.agents/skills/rtk-token-optimizer/SKILL.md` |
| Caveman | project-scope Caveman fallback | `.agents/skills/caveman/SKILL.md` |
| Hallmark | pack | `.agents/skills/hallmark/SKILL.md` |
| Taste Skill | pack | `.agents/skills/taste-skill/SKILL.md` |
| Superpowers | pack | `.agents/skills/superpowers/SKILL.md` |
| ECC | pack | `.agents/skills/ecc/SKILL.md` |
| Understand Anything | pack | `.agents/skills/understand-anything/SKILL.md` |
| Audit-recommended skills | audit composer | `.agents/skills/<recommendation>/SKILL.md` |

Audit-recommended skills may include `typescript-quality`, `frontend-ui`, `shadcn-radix-ui`, `seo-metadata`, `db-migration`, and `api-contract` when matching project signals are detected.
