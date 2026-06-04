# add

Use `add` to add one or more packs.

```bash
mansafara add hallmark --scope project
mansafara add hallmark taste-skill --scope project
mansafara add rtk --scope project
mansafara add caveman --scope project
mansafara add rtk --scope global
mansafara add caveman --scope global
mansafara add understand-anything --as audit --scope project
mansafara add codegraph --as mcp --dry-run
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--scope project` | Install from the upstream source first, then write project-local config, lockfile, and safe fallback skills only after source install succeeds. |
| `--scope global` | Run the explicit upstream global/native installer for the selected pack/target. No Mansafara project files are written. |
| `--mode` | Store a mode label for the pack. |
| `--as` | Store a representation type such as `audit` or `mcp`. |
| `--dry-run` | Preview without writing. |

## RTK And Caveman Through Add

`add rtk --scope project` tries the configured upstream RTK install route first. On macOS that route is Homebrew: `brew install rtk`. If native install fails or is unavailable, Mansafara aborts and does not register the pack.

`add caveman --scope project` tries Caveman's upstream install route for the selected target. If that install fails, Mansafara aborts and does not register the pack.

## GitHub Skill Packs

Skill packs such as Hallmark, Taste Skill, ECC, and Understand Anything install from their upstream GitHub source first:

```bash
npx -y skills add Nutlope/hallmark -a opencode -y
npx -y skills add Leonxlnx/taste-skill --skill design-taste-frontend -a opencode -y
npx -y skills add affaan-m/ECC -a opencode -y
npx -y skills add Lum1104/Understand-Anything -a opencode -y
```

Mansafara runs the matching route for the selected pack and target. For Codex it uses `-a codex`; for both targets it passes both agents. The skill content should come from the upstream installer into the project skill directory. Mansafara then records config, lockfile source metadata, and optional `AGENTS.md` routing.

If no OpenCode or Codex setup folder exists and you choose `Skip target folders`, packs with a shared GitHub skill installer still install the shared skill. Packs that only have a target-specific install route, such as Caveman for OpenCode/Codex, abort instead.

## Writes

Project-scope add can write supported safe files when run without `--dry-run`, but only after upstream source install succeeds.

Global-scope add runs upstream/native installers when the user chooses a target. If upstream install fails, Mansafara stops and writes no project files.
