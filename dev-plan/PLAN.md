# PLAN.md — Major Refactor Plan for mansa AI Kit v1

> Status: strict revision after re-audit.
> Main decision: mansa v1 is simplified into a safe, idempotent setup CLI focused on OpenCode + Codex with shared skills in `.agents/skills/`.
>
> **There must be no `ai-stack.config.json` or `ai-stack.lock.json`.** The two official project state files are:
>
> - `mansa.config.json`
> - `mansa.lock.json`
>
> The word `stack` must not appear in the project state file names.

## Current Implementation Checkpoint — 2026-06-05

This checkpoint records what has been implemented in this working tree.

```txt
Implemented:
- v1-only CLI command surface: init, add, remove, doctor, status, list, rtk, caveman.
- mansa.config.json and mansa.lock.json state files.
- legacy ai-stack detection and backup migration path.
- OperationPlan-based preview/apply flow.
- unmanaged conflict blocking.
- transactional rollback.
- managed AGENTS.md blocks.
- checksum-backed lockfile entries.
- shared .agents/skills output.
- flat Superpowers skill folders.
- Hallmark shared skill folder.
- OpenCode and Codex project scaffolds.
- doctor validation for state files, forbidden paths, lock-owned files, checksums, managed blocks, tool config, and skill frontmatter.
- approved RTK and Caveman native installer commands can run after user approval and are blocked in dry-run/no-install.
- focused v1 tests, docs rewrite, typecheck, test, build, and temp-project smoke verification.

Still open:
- real upstream source fetch/cache for Superpowers and Hallmark.
- full source-copy validation against upstream repositories.
- OpenCode plugin merge mode for Superpowers.
- preserving/merging existing opencode.json instead of blocking unmanaged conflicts.
- remaining RTK native lifecycle: global/project/both scope prompt, global structure detection, uninstall.
- remaining Caveman native lifecycle: full detection matrix, install state detection, uninstall.
- optional runtime proofs with installed opencode/codex binaries.
```

## CLI_PRD.md Implementation Checkpoint — 2026-06-05

This checkpoint records the CLI UX PRD status from `dev-plan/CLI_PRD.md`.

```txt
Implemented:
- primary CLI executable name is mansa, with mansafara retained as package alias.
- required command list includes init, add, remove, doctor, status, list.
- list command prints supported targets, project packs, token reducers, and scopes.
- write commands accept --dry-run, --yes, --force, --cwd, --verbose, --json, and --no-install.
- init is interactive by default when not run with --yes, --dry-run, or --json.
- approved native commands now execute when install is allowed; --dry-run and --no-install never run installers.
- RTK native flow checks existing `rtk --version`, requires `rtk gain`, checks Cargo before installing, uses `cargo install --git https://github.com/rtk-ai/rtk`, and runs guarded `rtk init`.
- Caveman native flow uses upstream OpenCode and Codex commands per selected target.
- CLI preview shows full native commands before execution.
- non-interactive init still supports target, packs, token reducers, dry-run, and yes mode.
- docs now use mansa command examples.
- built CLI smoke verifies mansa --help, mansa list --json, mansa status --json, and the PLAN temp-project flow.

Still open:
- full PRD transcript-quality interactive UX for every conflict and duplicate.
- richer environment scan transcript for first-time setup.
- save-plan-only and full diff preview.
- force-mode backup-and-replace behavior.
- JSON output for every non-write command beyond status/list and write-plan preview.
- repair, explain, and update optional commands.
- golden CLI transcript tests.
```

---

## 0. Non-Negotiable Rules

This section is mandatory for implementation and review. If there is a conflict with any later phase, this section wins.

```txt
1. Project shared skills must live in `.agents/skills/`.
2. Do not use `.opencode/skills/` or `.codex/skills/` as the default mansa v1 pack output.
3. OpenCode and Codex must read the same skill source from `.agents/skills/`.
4. Superpowers must not be generated as `.agents/skills/superpowers/SKILL.md`.
5. Superpowers must be materialized as flat per-skill folders, for example:
   - .agents/skills/brainstorming/SKILL.md
   - .agents/skills/using-superpowers/SKILL.md
   - .agents/skills/writing-plans/SKILL.md
   - .agents/skills/executing-plans/SKILL.md
6. Hallmark may be generated as one skill:
   - .agents/skills/hallmark/SKILL.md
   - .agents/skills/hallmark/references/*
7. Global setup is allowed only for RTK and Caveman.
8. Superpowers and Hallmark are project-level only in v1.
9. Every generated file must be recorded in `mansa.lock.json`.
10. Remove commands may delete only files recorded in `mansa.lock.json` or mansa managed blocks.
11. Do not overwrite user files that are not managed by Mansafara.
12. If an old setup already exists, do not rewrite it automatically. Prompt the user or skip safely.
13. `--dry-run` must not write files and must not run installers.
14. `--yes` must not overwrite unmanaged conflicts.
15. Old audit/composer/sync/target-switcher features must not remain active.
```

---

## 1. Main Refactor Goal

This refactor changes mansa AI Kit from an overly broad framework into a focused setup CLI for:

```txt
1. OpenCode project setup.
2. Codex project setup.
3. Both OpenCode and Codex in one project.
4. Shared skills via `.agents/skills/`.
5. Optional token reduction through RTK and Caveman.
6. v1 project packs:
   - Superpowers
   - Hallmark
7. Safe commands:
   - init
   - add
   - remove
   - doctor
   - status
8. Dry-run, lockfile, conflict detection, rollback, and acceptance proof.
```

The final goal is not feature volume. The final goal is a setup tool that:

```txt
- works from a fresh project,
- can be re-run without duplicates,
- detects existing configuration,
- can skip safely,
- can be validated through doctor,
- can be removed without damaging user configuration.
```

---

## 2. Source-of-Truth Documentation

Implementation must refer to these sources. Do not invent structures.

```txt
RTK:
- https://github.com/rtk-ai/rtk/blob/develop/INSTALL.md

Caveman:
- https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md

OpenCode:
- https://opencode.ai/docs
- https://opencode.ai/docs/config
- https://opencode.ai/docs/skills
- https://opencode.ai/docs/agents
- https://opencode.ai/docs/commands
- https://opencode.ai/docs/plugins

Codex:
- https://developers.openai.com/codex
- https://developers.openai.com/codex/skills
- https://developers.openai.com/codex/guides/agents-md
- https://developers.openai.com/codex/config-basic
- https://developers.openai.com/codex/cli/reference

Superpowers:
- https://github.com/obra/superpowers
- https://github.com/obra/superpowers/tree/main/skills
- https://github.com/obra/superpowers/blob/main/docs/README.opencode.md
- https://github.com/obra/superpowers/blob/main/docs/README.codex.md

Hallmark:
- https://github.com/nutlope/hallmark
```

Implementation comment rule:

```txt
If upstream source changes or implementation differs from the docs, add a code comment with:
- source URL
- audit date
- fallback reason
- output path generated by Mansafara
```

---

## 3. v1 Scope

### 3.1 Allowed global items

Only two packs may be global:

```txt
rtk
caveman
```

Global output is not allowed for:

```txt
superpowers
hallmark
generated project skills
old generated agents
audit engine
composer engine
docs sync
target switcher
```

### 3.2 Allowed project items

Project targets:

```txt
opencode
codex
both
```

v1 project packs:

```txt
superpowers
hallmark
```

Official project state:

```txt
mansa.config.json
mansa.lock.json
```

Official shared skill root:

```txt
.agents/skills/
```

Tool config roots:

```txt
.opencode/
.codex/
AGENTS.md
opencode.json
```

### 3.3 Default output that is forbidden

```txt
ai-stack.config.json
ai-stack.lock.json
mansa-stack.config.json
mansa-stack.lock.json
.opencode/skills/superpowers/SKILL.md
.opencode/skills/hallmark/SKILL.md
.codex/skills/superpowers/SKILL.md
.codex/skills/hallmark/SKILL.md
```

Notes:

```txt
OpenCode supports `.opencode/skills/`, but mansa v1 must not use it as the default because the project goal is one shared skill source in `.agents/skills/`.
Codex also supports `.agents/skills/` as a repository skill path. Therefore `.agents/skills/` is the canonical output.
```

---

## 4. Final Project Output Structure

### 4.1 Fresh project with target `both` and packs Superpowers + Hallmark

Expected result:

```txt
project/
├─ AGENTS.md
├─ mansa.config.json
├─ mansa.lock.json
├─ opencode.json
├─ .agents/
│  └─ skills/
│     ├─ brainstorming/
│     │  └─ SKILL.md
│     ├─ dispatching-parallel-agents/
│     │  └─ SKILL.md
│     ├─ executing-plans/
│     │  └─ SKILL.md
│     ├─ finishing-a-development-branch/
│     │  └─ SKILL.md
│     ├─ receiving-code-review/
│     │  └─ SKILL.md
│     ├─ requesting-code-review/
│     │  └─ SKILL.md
│     ├─ subagent-driven-development/
│     │  └─ SKILL.md
│     ├─ systematic-debugging/
│     │  └─ SKILL.md
│     ├─ test-driven-development/
│     │  └─ SKILL.md
│     ├─ using-git-worktrees/
│     │  └─ SKILL.md
│     ├─ using-superpowers/
│     │  └─ SKILL.md
│     ├─ verification-before-completion/
│     │  └─ SKILL.md
│     ├─ writing-plans/
│     │  └─ SKILL.md
│     ├─ writing-skills/
│     │  └─ SKILL.md
│     └─ hallmark/
│        ├─ SKILL.md
│        └─ references/
│           └─ ...
├─ .opencode/
│  ├─ agents/
│  │  └─ example-agent.md
│  ├─ commands/
│  │  └─ example-command.md
│  ├─ plugins/
│  │  └─ example-plugin.ts
│  ├─ tools/
│  │  └─ example-tool.ts
│  └─ package.json
└─ .codex/
   ├─ config.toml
   ├─ agents/
   │  └─ example-agent.toml
   └─ plugins/
      └─ example/
         └─ .codex-plugin/
            └─ plugin.json
```

Important:

```txt
- `.agents/skills/` is the canonical skill output.
- `.opencode/skills/` is not created by default.
- `.codex/skills/` is not created by default.
- Superpowers skill folders are flat under `.agents/skills/`, not nested under `.agents/skills/superpowers/`.
```

### 4.2 OpenCode-only project

```txt
project/
├─ AGENTS.md
├─ mansa.config.json
├─ mansa.lock.json
├─ opencode.json
├─ .agents/
│  └─ skills/
│     ├─ brainstorming/
│     ├─ using-superpowers/
│     ├─ writing-plans/
│     └─ hallmark/
└─ .opencode/
   ├─ agents/
   ├─ commands/
   ├─ plugins/
   ├─ tools/
   └─ package.json
```

### 4.3 Codex-only project

```txt
project/
├─ AGENTS.md
├─ mansa.config.json
├─ mansa.lock.json
├─ .agents/
│  └─ skills/
│     ├─ brainstorming/
│     ├─ using-superpowers/
│     ├─ writing-plans/
│     └─ hallmark/
└─ .codex/
   ├─ config.toml
   ├─ agents/
   └─ plugins/
```

---

## 5. State Files: Required Rename and Final Format

### 5.1 Mandatory rename

All old references must be removed:

```txt
ai-stack.config.json
ai-stack.lock.json
aiStack
ai_stack
stackConfig
stackLock
```

Replace them with:

```txt
mansa.config.json
mansa.lock.json
mansaConfig
mansaLock
```

Migration rule:

```txt
If an old project has ai-stack.config.json or ai-stack.lock.json:
1. Do not delete them automatically.
2. Print a warning: legacy mansa state found.
3. Offer migration:
   - migrate to mansa.config.json + mansa.lock.json
   - keep legacy and continue with skip
   - abort
4. If the user chooses migrate:
   - read the legacy files
   - write new mansa.* files
   - back up legacy files to .mansa/backups/<timestamp>/
   - do not delete legacy files unless the user explicitly chooses delete legacy
```

### 5.2 `mansa.config.json`

The config stores user intent, not every file detail.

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

### 5.3 `mansa.lock.json`

The lockfile stores actual state and all managed files.

```json
{
  "version": 1,
  "generatedAt": "2026-06-04T00:00:00.000Z",
  "projectRoot": "/absolute/path/to/project",
  "skillRoot": ".agents/skills",
  "targets": {
    "opencode": {
      "enabled": true,
      "files": [
        {
          "path": "opencode.json",
          "managed": "patch",
          "sha256": "..."
        },
        {
          "path": ".opencode/package.json",
          "managed": "file",
          "sha256": "..."
        }
      ]
    },
    "codex": {
      "enabled": true,
      "files": [
        {
          "path": ".codex/config.toml",
          "managed": "file",
          "sha256": "..."
        }
      ]
    }
  },
  "packs": {
    "superpowers": {
      "source": {
        "repo": "obra/superpowers",
        "ref": "main",
        "sourcePath": "skills",
        "mode": "shared-agents-flat-skills"
      },
      "skills": [
        "brainstorming",
        "using-superpowers",
        "writing-plans"
      ],
      "files": [
        {
          "path": ".agents/skills/brainstorming/SKILL.md",
          "managed": "file",
          "sha256": "..."
        }
      ]
    },
    "hallmark": {
      "source": {
        "repo": "nutlope/hallmark",
        "ref": "main",
        "sourcePath": "skills/hallmark",
        "mode": "shared-agents-ug-skill"
      },
      "files": [
        {
          "path": ".agents/skills/hallmark/SKILL.md",
          "managed": "file",
          "sha256": "..."
        }
      ]
    }
  },
  "tokenReducers": {
    "rtk": {
      "enabled": true,
      "scope": ["global", "project"],
      "proofCommands": ["rtk --version", "rtk gain", "rtk init --show"]
    },
    "caveman": {
      "enabled": true,
      "scope": ["global", "project"],
      "proofCommands": [
        "node bin/install.js --list",
        "npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode"
      ]
    }
  },
  "managedBlocks": [
    {
      "path": "AGENTS.md",
      "start": "<!-- mansafara:start -->",
      "end": "<!-- mansafara:end -->",
      "sha256": "..."
    }
  ]
}
```

Rules:

```txt
1. Write the lockfile last after all validation succeeds.
2. Every generated file must be added to the lockfile.
3. Patched files must be recorded as managed patches, not full-owned files.
4. Remove must use only the lockfile file list and managed block list.
5. If a checksum changed, remove must prompt skip/backup/delete.
```

---

## 6. Source Validation Layer

### 6.1 Internal source lock

Add the internal source lock:

```txt
src/source-lock.json
```

Minimum content:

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

Release rule:

```txt
For stable releases, pin each ref to a tag or commit hash.
For dev mode, main/develop is allowed, but doctor must report that the source is not pinned.
```

### 6.2 Source validation steps for source-copy packs

```txt
1. Resolve source repo/ref from source-lock.
2. Fetch/copy source into cache:
   - .mansa/sources/<pack>/<ref>/
3. Validate expected source path.
4. Validate every SKILL.md.
5. Validate frontmatter:
   - name required
   - description required
   - name must match folder
   - lowercase/kebab-case
6. Validate references/assets/scripts paths.
7. Reject path traversal.
8. Reject symlinks by default.
9. Build write plan.
10. Apply only after dry-run and conflict handling are complete.
```

---

## 7. RTK Detailed Flow and Structure

RTK is treated as a native upstream tool. mansa must not invent its own RTK structure.

### 7.1 RTK install mode

Default install command:

```bash
cargo install --git https://github.com/rtk-ai/rtk
```

Do not use this default:

```bash
cargo install rtk
```

Reason:

```txt
There is a risk of wrong-package/name collision. After installation, `rtk gain` must succeed.
```

### 7.2 RTK detection order

```txt
1. Check binary:
   - rtk --version
2. Check correctness:
   - rtk gain
3. If `rtk --version` succeeds and `rtk gain` succeeds:
   - mark RTK as valid
   - do not reinstall
4. If `rtk --version` succeeds but `rtk gain` fails:
   - mark RTK as wrong/invalid
   - offer `cargo uninstall rtk` if the binary came from cargo
   - do not continue to init
5. If RTK is missing:
   - check cargo --version
6. If cargo is missing:
   - stop the RTK step
   - print: install Rust/Cargo, then rerun mansa init
7. If cargo is available:
   - run cargo install --git https://github.com/rtk-ai/rtk
   - rerun rtk --version
   - rerun rtk gain
8. If proof succeeds:
   - continue to RTK init scope
```

### 7.3 RTK scope prompt

If the user selects RTK:

```txt
Install RTK where?
- Global
- Project
- Both
- Skip / Next
```

Default recommendation:

```txt
- Global for users who want RTK active across projects.
- Project for users who want explicit local instructions only.
- Both only if the user understands the effect.
```

### 7.4 Global RTK structure to detect

Based on native RTK global init:

```txt
~/.claude/hooks/rtk-rewrite.sh
~/.claude/RTK.md
~/.claude/CLAUDE.md             # contains reference @RTK.md
~/.claude/settings.json         # contains RTK hook entry if user approved patch
~/.claude/settings.json.bak     # backup if upstream creates backup
```

Global detection:

```txt
1. File exists: ~/.claude/hooks/rtk-rewrite.sh
2. File exists: ~/.claude/RTK.md
3. ~/.claude/CLAUDE.md contains @RTK.md
4. rtk init --show contains hook status if the command supports it
5. rtk gain succeeds
```

mansa must not write directly to these global files except through native `rtk init -g` or an explicit user-selected manual patch mode.

### 7.5 Project RTK structure to detect

Based on native local RTK init:

```txt
project/
└─ CLAUDE.md                    # local RTK block if user chooses project init
```

For the OpenCode/Codex project bridge, mansa may add instructions to the managed `AGENTS.md` block, but it must be accurate:

```txt
- RTK native init is not an official OpenCode/Codex plugin.
- RTK can be used as a command wrapper: `rtk <command>`.
- OpenCode/Codex guidance may suggest using `rtk` for suitable commands after `rtk gain` is valid.
```

AGENTS.md managed note for RTK:

```md
<!-- mansafara:rtk:start -->
### RTK Command Guidance

RTK is available as a command wrapper. Prefer `rtk <command>` for shell commands where token reduction is useful. Verify with `rtk gain` before relying on it.
<!-- mansafara:rtk:end -->
```

### 7.6 RTK init commands

Interactive global:

```bash
rtk init -g
```

Global minimal:

```bash
rtk init -g --hook-only
```

Global non-interactive only if the user explicitly passes `--yes` and selects the RTK step:

```bash
rtk init -g --auto-patch
```

Manual control:

```bash
rtk init -g --no-patch
```

Project/local:

```bash
rtk init
```

Show state:

```bash
rtk init --show
```

Proof commands:

```bash
rtk --version
rtk gain
rtk init --show
rtk ls .
rtk git status
```

### 7.7 RTK remove rules

Project scope:

```txt
1. Remove only the mansa RTK AGENTS.md managed block.
2. Do not edit CLAUDE.md unless it was written by mansa and locked.
3. If native `rtk init` wrote CLAUDE.md, print manual cleanup instructions.
```

Global scope:

```bash
rtk init -g --uninstall
```

Binary uninstall only after explicit confirmation:

```bash
cargo uninstall rtk
```

### 7.8 RTK acceptance criteria

```txt
[ ] `rtk --version` exits 0.
[ ] `rtk gain` exits 0 and output indicates token savings/gain behavior.
[ ] If global selected, `rtk init -g` or selected variant completed.
[ ] If global selected, `rtk init --show` reports hook status if available.
[ ] If project selected, project RTK instruction/block exists only where expected.
[ ] `mansa.lock.json` records only Mansafara-managed RTK project artifacts.
[ ] mansa does not claim an OpenCode/Codex native RTK plugin unless upstream docs prove it.
[ ] `mansa doctor` can detect RTK valid, missing, or wrong-binary state.
```

---

## 8. Caveman Detailed Flow and Structure

Caveman is treated as an upstream-native installer for global/native agent installs, and as a managed project rule/skill only if mansa needs a controlled project-local install.

### 8.1 Caveman detection order

```txt
1. Check Node/npm/npx availability.
2. Check whether the user wants the Caveman token reducer step.
3. Run a read-only upstream list if source is available:
   - node bin/install.js --list
   or use npx dry-run/list equivalent if the repo is not cloned.
4. Detect OpenCode global Caveman.
5. Detect OpenCode project Caveman.
6. Detect Codex global Caveman.
7. Detect Codex project Caveman.
8. Detect AGENTS.md Caveman managed block.
9. Summarize installed/missing targets.
10. Already-installed targets must be disabled by default in the prompt.
11. Always offer Next/Skip so project setup can continue.
```

### 8.2 Caveman install commands by target

OpenCode native/global:

```bash
npx -y github:JuliusBrussee/caveman -- --only opencode
```

OpenCode native/global dry-run:

```bash
npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode
```

Codex skill install through skills CLI:

```bash
npx skills add JuliusBrussee/caveman -a codex
```

Unified all detected:

```bash
npx -y github:JuliusBrussee/caveman -- --all
```

Unified dry-run all detected:

```bash
npx -y github:JuliusBrussee/caveman -- --dry-run --all
```

Project/repo rule files only, if explicitly selected:

```bash
npx -y github:JuliusBrussee/caveman -- --with-init --only opencode
```

Uninstall native global:

```bash
npx -y github:JuliusBrussee/caveman -- --uninstall
```

### 8.3 Global OpenCode Caveman structure to detect

Caveman upstream OpenCode uninstall docs mention these areas. mansa must detect them conservatively:

```txt
~/.config/opencode/plugins/caveman/
~/.config/opencode/opencode.json or equivalent opencode global config file
  - plugin entry containing caveman
  - mcp.caveman-shrink entry if enabled
~/.config/opencode/agents/*caveman*
~/.config/opencode/commands/*caveman*
~/.config/opencode/skills/*caveman*
OpenCode AGENTS.md caveman block if upstream wrote it
OpenCode caveman flag file if upstream wrote it
```

Detection result states:

```txt
valid-installed
partial-installed
missing
unknown
```

Rules:

```txt
- Do not manually delete global OpenCode Caveman unless the user confirms uninstall.
- Prefer upstream uninstall for native global installs.
- If partial-installed, doctor must print the exact missing pieces.
```

### 8.4 Global Codex Caveman structure to detect

Codex Caveman install is through `npx skills add JuliusBrussee/caveman -a codex`.

Potential locations to inspect:

```txt
~/.agents/skills/caveman/SKILL.md
~/.codex/skills/caveman/SKILL.md if the current skills CLI/tool writes there
Codex skill registry metadata if skills CLI exposes it
```

mansa must not assume one path blindly. Detection should be:

```txt
1. Check known skill paths.
2. Check `npx skills` metadata if available.
3. If the command is unavailable, mark unknown and print the install command.
4. If a skill path exists and SKILL.md frontmatter is valid, mark valid-installed.
```

### 8.5 Caveman project structure controlled by Mansafara

If the user chooses project-local Caveman without native global side effects, mansa writes managed project artifacts:

```txt
project/
├─ AGENTS.md                    # mansa caveman block
├─ mansa.lock.json              # records Caveman managed files/block
└─ .agents/
   └─ skills/
      └─ caveman/
         └─ SKILL.md            # only if mansa chooses managed skill-copy mode
```

Optional OpenCode project rule path if the user explicitly wants upstream `--with-init`:

```txt
project/
└─ .opencode/
   └─ AGENTS.md                 # upstream rule file; not default mansa output
```

Rules:

```txt
1. Default project Caveman should avoid global side effects.
2. If using upstream `--with-init`, show that it may write repo-local rule files.
3. Any project file created by mansa must be locked.
4. If upstream writes files that mansa did not plan, doctor must detect and report them as unmanaged upstream files.
```

### 8.6 Caveman prompt behavior

If no Caveman is detected:

```txt
Install Caveman?
- OpenCode global/native
- Codex global/native
- Project-local managed
- Both global + project
- Skip / Next
```

If partially detected:

```txt
Caveman detected:
- OpenCode global: installed
- Codex global: missing
- Project local: missing

Choose:
- Install missing only
- Update/reinstall existing
- Skip / Next
```

If fully detected:

```txt
Caveman already detected for selected targets.
- Next
- Reinstall/update
- Show details
```

### 8.7 Caveman proof commands

Independent proof commands:

```bash
node bin/install.js --list
npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode
npx skills add JuliusBrussee/caveman -a codex --dry-run
```

If `npx skills add ... --dry-run` is not supported by the current skills CLI, fallback proof:

```bash
npx skills add JuliusBrussee/caveman -a codex
# then check one of:
ls ~/.agents/skills/caveman
ls ~/.codex/skills/caveman
```

OpenCode runtime proof:

```bash
opencode run --print-logs "Say /caveman status or confirm Caveman is available" 2>&1 | grep -i caveman
```

Codex runtime proof:

```bash
codex exec --cd . "Check whether the caveman skill is available. Do not edit files."
```

### 8.8 Caveman acceptance criteria

```txt
[ ] Node/npm/npx dependency checked before Caveman install.
[ ] Existing Caveman global/project state detected before prompt.
[ ] Already-installed targets are not reinstalled by default.
[ ] User can choose Next/Skip and continue project setup.
[ ] OpenCode native install uses upstream command when global/native is selected.
[ ] Codex install uses `npx skills add JuliusBrussee/caveman -a codex` when native Codex is selected.
[ ] Project-local managed install writes only AGENTS.md block and optional `.agents/skills/caveman/` if selected.
[ ] All project files written by mansa are recorded in `mansa.lock.json`.
[ ] Native global uninstall uses upstream uninstall command or explicit manual cleanup guidance.
[ ] Doctor reports valid/partial/missing Caveman state.
```

---

## 9. Superpowers Detailed Flow

### 9.1 Critical structure rule

The Superpowers source repo has a `skills/` directory containing many skill folders. mansa must copy each skill folder directly under `.agents/skills/`.

Correct:

```txt
.agents/skills/brainstorming/SKILL.md
.agents/skills/using-superpowers/SKILL.md
.agents/skills/writing-plans/SKILL.md
```

Wrong:

```txt
.agents/skills/superpowers/SKILL.md
.agents/skills/superpowers/brainstorming/SKILL.md    # not default v1
.opencode/skills/superpowers/SKILL.md
.codex/skills/superpowers/SKILL.md
```

### 9.2 Expected Superpowers skill list

At audit time, the source includes at least:

```txt
brainstorming
dispatching-parallel-agents
executing-plans
finishing-a-development-branch
receiving-code-review
requesting-code-review
subagent-driven-development
systematic-debugging
test-driven-development
using-git-worktrees
using-superpowers
verification-before-completion
writing-plans
writing-skills
```

Implementation rule:

```txt
Do not hardcode this as final forever.
Read the source `skills/` directory, validate each child folder with SKILL.md, then materialize valid folders.
Keep this expected list as an acceptance baseline only.
```

### 9.3 OpenCode Superpowers behavior

The OpenCode Superpowers path is a plugin entry in `opencode.json`:

```json
{
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]
}
```

mansa v1 should support both:

```txt
A. Shared project skill mode:
   - Copy Superpowers flat skills into `.agents/skills/`.
   - Works as shared repository skills for OpenCode/Codex.

B. OpenCode native plugin mode:
   - Patch opencode.json plugin array.
   - Do not duplicate plugin entry.
   - Do not remove user plugin entries.
```

Default recommendation:

```txt
- For OpenCode target: enable plugin entry plus shared `.agents/skills/`.
- If plugin install fails or user disables plugin mode: shared `.agents/skills/` remains a valid fallback.
```

### 9.4 Codex Superpowers behavior

Codex can discover repo skills from `.agents/skills/`. mansa v1 should prefer project-local `.agents/skills/` over global symlink/junction.

Default:

```txt
- Copy Superpowers flat skill folders from source `skills/` to `.agents/skills/`.
- Do not create symlink by default.
- Do not write to `~/.agents/skills` for project setup.
```

### 9.5 Superpowers validation

```txt
1. Source repo exists in cache.
2. Source has a `skills/` directory.
3. Every installed skill folder has SKILL.md.
4. Every SKILL.md has valid frontmatter.
5. Folder name equals frontmatter `name`.
6. No path traversal.
7. No symlink by default.
8. `using-superpowers` exists; warn if missing.
9. `mansa.lock.json` records every copied skill file.
```

### 9.6 Superpowers proof commands

File proof:

```bash
test -f .agents/skills/using-superpowers/SKILL.md
test -f .agents/skills/brainstorming/SKILL.md
```

OpenCode proof:

```bash
opencode run --print-logs "Tell me about your superpowers" 2>&1 | grep -i superpowers
```

Codex proof:

```bash
codex exec --cd . "List project skills you can see. Do not edit files."
```

mansa doctor proof:

```bash
mansa doctor --target both --pack superpowers
```

### 9.7 Superpowers acceptance criteria

```txt
[ ] Superpowers is not installed as one `superpowers/SKILL.md` folder.
[ ] Superpowers flat skill folders exist under `.agents/skills/`.
[ ] `using-superpowers` exists.
[ ] `brainstorming` exists.
[ ] `writing-plans` exists.
[ ] OpenCode plugin entry is merged if OpenCode target selected and plugin mode enabled.
[ ] opencode.json is not overwritten.
[ ] Codex sees repo skills from `.agents/skills/`.
[ ] Every generated Superpowers file is recorded in `mansa.lock.json`.
[ ] Re-running init does not duplicate or overwrite changed unmanaged skill files.
```

---

## 10. Hallmark Detailed Flow

### 10.1 Hallmark target strategy

Hallmark official README targets Claude Code, Cursor, and Codex. For OpenCode, mansa uses the Other/UG adapter because Hallmark source is portable skill content:

```txt
skills/hallmark/SKILL.md
skills/hallmark/references/*
```

Default mansa output:

```txt
.agents/skills/hallmark/SKILL.md
.agents/skills/hallmark/references/*
```

Wrong default output:

```txt
.opencode/skills/hallmark/SKILL.md
.codex/skills/hallmark/SKILL.md
```

### 10.2 Hallmark validation

```txt
1. Source has `skills/hallmark/SKILL.md`.
2. Source has `skills/hallmark/references/` if upstream provides it.
3. SKILL.md frontmatter has name and description.
4. `name` is `hallmark`.
5. References are copied relative to the hallmark skill folder.
6. No symlink by default.
7. No tool-local duplicate copy by default.
```

### 10.3 Hallmark proof commands

File proof:

```bash
test -f .agents/skills/hallmark/SKILL.md
```

OpenCode proof:

```bash
opencode run --print-logs "Use the hallmark skill to explain its UI design rules. Do not edit files." 2>&1 | grep -i hallmark
```

Codex proof:

```bash
codex exec --cd . "Check whether the hallmark skill is available. Do not edit files."
```

mansa doctor proof:

```bash
mansa doctor --target both --pack hallmark
```

### 10.4 Hallmark acceptance criteria

```txt
[ ] `.agents/skills/hallmark/SKILL.md` exists.
[ ] `.agents/skills/hallmark/references/` copied if present in source.
[ ] No `.opencode/skills/hallmark/` default output.
[ ] No `.codex/skills/hallmark/` default output.
[ ] OpenCode can discover Hallmark via `.agents/skills/`.
[ ] Codex can discover Hallmark via `.agents/skills/`.
[ ] `mansa.lock.json` records every Hallmark generated file.
[ ] Re-running init does not duplicate Hallmark.
```

---

## 11. OpenCode Project Adapter

### 11.1 OpenCode files to generate

For OpenCode target:

```txt
project/
├─ opencode.json
└─ .opencode/
   ├─ agents/
   │  └─ example-agent.md
   ├─ commands/
   │  └─ example-command.md
   ├─ plugins/
   │  └─ example-plugin.ts
   ├─ tools/
   │  └─ example-tool.ts
   └─ package.json
```

Do not generate by default:

```txt
.opencode/skills/
```

Reason:

```txt
Skills are shared through `.agents/skills/` in v1.
```

### 11.2 `opencode.json` behavior

If missing, create minimal:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": []
}
```

If Superpowers OpenCode plugin is selected, patch:

```json
{
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]
}
```

Patch rules:

```txt
1. Parse JSON.
2. Preserve user keys.
3. Preserve existing plugin entries.
4. Add Superpowers plugin only if missing.
5. Do not sort destructively.
6. If JSON is invalid, back up and fail with an actionable message.
```

### 11.3 OpenCode package behavior

`.opencode/package.json` is needed only if mansa provides local plugins/tools with dependencies.

Default example:

```json
{
  "private": true,
  "type": "module",
  "dependencies": {},
  "devDependencies": {}
}
```

`package-lock.json` rule:

```txt
1. Do not require package-lock if no npm install is run.
2. If mansa runs npm install, package-lock may appear and must be locked.
3. If OpenCode/Bun handles plugin install, do not fake package-lock.
```

### 11.4 OpenCode proof commands

Dependency proof:

```bash
opencode --version
```

Config proof:

```bash
node -e "JSON.parse(require('fs').readFileSync('opencode.json','utf8')); console.log('ok')"
```

Runtime proof:

```bash
opencode run --print-logs "List available project skills. Do not edit files."
```

Superpowers plugin proof:

```bash
opencode run --print-logs "Tell me about your superpowers" 2>&1 | grep -i superpowers
```

### 11.5 OpenCode acceptance criteria

```txt
[ ] `.opencode/agents/` exists.
[ ] `.opencode/commands/` exists.
[ ] `.opencode/plugins/` exists.
[ ] `.opencode/tools/` exists.
[ ] `.opencode/skills/` is not generated by default.
[ ] `opencode.json` exists and parses.
[ ] Existing `opencode.json` is merged, not overwritten.
[ ] Superpowers plugin entry added only once if selected.
[ ] OpenCode can run independently with `opencode run` proof command.
[ ] All Mansafara-created OpenCode files are in `mansa.lock.json`.
```

---

## 12. Codex Project Adapter

### 12.1 Codex files to generate

For Codex target:

```txt
project/
└─ .codex/
   ├─ config.toml
   ├─ agents/
   │  └─ example-agent.toml
   └─ plugins/
      └─ example/
         └─ .codex-plugin/
            └─ plugin.json
```

Do not generate by default:

```txt
.codex/skills/
```

Reason:

```txt
Codex repo skills are read from `.agents/skills/`.
```

### 12.2 `.codex/config.toml` behavior

If missing, create minimal:

```toml
# Managed by mansa AI Kit only where marked.

[features]
# Enable only if user selected features that require it.
# multi_agent = true
```

Patch rules:

```txt
1. Preserve existing config.
2. Patch only the mansa managed section.
3. If TOML is invalid, fail with backup option.
4. Do not add unknown Codex config keys unless docs verify them.
```

### 12.3 Codex plugin example behavior

The plugin example is optional and disabled. It exists only to show structure.

```json
{
  "name": "mansa-example-plugin",
  "version": "0.0.0",
  "description": "Disabled example plugin scaffold generated by Mansafara.",
  "enabled": false
}
```

Rules:

```txt
1. Do not claim the plugin is installed.
2. Do not rely on the plugin example for runtime.
3. Real skills come from `.agents/skills/`.
```

### 12.4 Codex proof commands

Dependency proof:

```bash
codex --version
codex doctor
```

Config proof:

```bash
codex exec --cd . "Read project config and list available skills. Do not edit files."
```

Non-interactive proof:

```bash
codex exec --cd . "Confirm whether using-superpowers and hallmark are visible as project skills. Do not edit files."
```

### 12.5 Codex acceptance criteria

```txt
[ ] `.codex/config.toml` exists if Codex target selected.
[ ] `.codex/agents/` exists if example agents enabled.
[ ] `.codex/plugins/example/.codex-plugin/plugin.json` exists only as a disabled example if examples are enabled.
[ ] `.codex/skills/` is not generated by default.
[ ] Codex sees project skills from `.agents/skills/`.
[ ] Codex can run independently with `codex exec` proof command.
[ ] All Mansafara-created Codex files are in `mansa.lock.json`.
```

---

## 13. AGENTS.md Managed Block

### 13.1 If `AGENTS.md` is missing

Create:

```md
# AGENTS.md

<!-- mansafara:start -->
## mansa AI Kit

Targets:
- OpenCode
- Codex

Project skill root:
- `.agents/skills/`

Installed project packs:
- Superpowers
- Hallmark

Rules:
- Use project-local skills from `.agents/skills/`.
- Do not duplicate pack skills into `.opencode/skills/` or `.codex/skills/` unless explicitly requested.
- Do not overwrite user configuration outside mansa managed blocks.
<!-- mansafara:end -->
```

### 13.2 If `AGENTS.md` exists

```txt
1. Search for the mansa managed block.
2. If the block exists, update only inside the block.
3. If the block is missing, append the block at the end.
4. Never rewrite user content outside the block.
5. Record block checksum in `mansa.lock.json`.
```

### 13.3 Optional pack-specific blocks

RTK:

```md
<!-- mansafara:rtk:start -->
### RTK Guidance

RTK is available as a command wrapper. Prefer `rtk <command>` only after `rtk gain` succeeds.
<!-- mansafara:rtk:end -->
```

Caveman:

```md
<!-- mansafara:caveman:start -->
### Caveman Guidance

Caveman is installed or available for the selected AI tools. If a target requires per-session activation, use `/caveman`.
<!-- mansafara:caveman:end -->
```

---

## 14. Init Command Full Flow

Command:

```bash
mansa init
```

Flags:

```bash
mansa init --dry-run
mansa init --yes
mansa init --target opencode
mansa init --target codex
mansa init --target both
mansa init --packs superpowers,hallmark
mansa init --skip-token-reducer
mansa init --no-examples
```

### 14.1 Full interactive sequence

```txt
START

Phase A — Resolve root
1. Detect project root.
2. Detect git root if available.
3. Use current working directory if no git root and user confirms.

Phase B — Load state
4. Check mansa.config.json.
5. Check mansa.lock.json.
6. Check legacy ai-stack.config.json / ai-stack.lock.json.
7. Offer migration if legacy exists.

Phase C — Detect existing project files
8. Check AGENTS.md.
9. Check .agents/skills.
10. Check .opencode.
11. Check opencode.json.
12. Check .codex.
13. Check existing Superpowers skills.
14. Check existing Hallmark skill.
15. Check unmanaged conflicts.

Phase D — Token reducer prompt
16. Ask token reducer choice:
    - Skip
    - RTK only
    - Caveman only
    - RTK + Caveman
    - Next if already setup

Phase E — RTK if selected
17. Run RTK detection.
18. Check cargo if RTK missing.
19. Install via cargo git if needed.
20. Verify rtk gain.
21. Run rtk init for selected scope.
22. Record project artifacts only if mansa owns them.

Phase F — Caveman if selected
23. Run Caveman detection.
24. Show installed/missing matrix.
25. Let user choose missing only/update/skip.
26. Run upstream dry-run first if native install.
27. Run native install or managed project install.
28. Verify target state.
29. Record project artifacts only if mansa owns them.

Phase G — Project target prompt
30. Ask target:
    - OpenCode
    - Codex
    - Both

Phase H — Pack prompt
31. Ask packs:
    - Superpowers
    - Hallmark

Phase I — Build plan
32. Validate source-lock.
33. Validate source repo/cache.
34. Build file create plan.
35. Build config patch plan.
36. Build managed block plan.
37. Build install/proof command plan.

Phase J — Conflict handling
38. Show files to create/update/skip.
39. Show conflicts.
40. For unmanaged conflict, default to skip.
41. For managed conflict, prompt update/backup/skip.

Phase K — Apply
42. Create backups.
43. Write temp files.
44. Patch config.
45. Move temp files into place.
46. Run package install only if needed.
47. Run native commands only if not dry-run.
48. Run validation subset.
49. Write mansa.config.json.
50. Write mansa.lock.json last.

Phase L — Final proof
51. Run doctor subset.
52. Print proof commands the user can run manually.
53. Print final status summary.
END
```

### 14.2 Non-interactive sequence

Example:

```bash
mansa init --target both --packs superpowers,hallmark --skip-token-reducer --yes
```

Rules:

```txt
1. No prompt.
2. Do not overwrite unmanaged conflicts.
3. Conflict default is skip.
4. Missing required dependency exits non-zero.
5. Lockfile is written only if apply succeeds.
```

Exit codes:

```txt
0 = success
1 = success with warnings
2 = missing dependency
3 = source validation failed
4 = unmanaged conflict requires user decision
5 = managed checksum conflict
6 = native installer failed
7 = rollback failed
```

---

## 15. Add Command

```bash
mansa add rtk
mansa add caveman
mansa add superpowers
mansa add hallmark
```

Flags:

```bash
--target opencode|codex|both
--scope global|project|both
--dry-run
--yes
--force
```

Rules:

```txt
1. rtk supports global/project/both.
2. caveman supports global/project/both.
3. superpowers is project-only in v1.
4. hallmark is project-only in v1.
5. If the user asks for global superpowers/hallmark, fail with a project-only message.
6. If the item is already installed, show status and default to skip.
7. `--force` can update managed files, but cannot overwrite unmanaged files.
```

---

## 16. Remove Command

```bash
mansa remove rtk
mansa remove caveman
mansa remove superpowers
mansa remove hallmark
```

Flags:

```bash
--target opencode|codex|both
--scope global|project|both
--dry-run
--yes
```

### 16.1 Remove Superpowers

```txt
1. Load mansa.lock.json.
2. Find pack `superpowers` files.
3. Delete only locked `.agents/skills/<superpower-skill>/...` files.
4. Do not delete unmanaged skills with the same name unless the user explicitly backs up and confirms.
5. Remove OpenCode Superpowers plugin entry only if the lockfile says mansa added it.
6. Update AGENTS.md managed block.
7. Remove empty directories only if safe.
8. Update lockfile.
```

### 16.2 Remove Hallmark

```txt
1. Load mansa.lock.json.
2. Delete only `.agents/skills/hallmark/*` files listed in the lock.
3. Do not touch `.opencode/skills/hallmark` or `.codex/skills/hallmark` if the user created them manually.
4. Update AGENTS.md managed block.
5. Remove empty directories only if safe.
6. Update lockfile.
```

### 16.3 Remove RTK

Project scope:

```txt
1. Remove mansa RTK AGENTS.md managed block.
2. Do not edit CLAUDE.md unless the lockfile proves mansa wrote it.
3. Print manual cleanup if native RTK wrote local CLAUDE.md.
```

Global scope:

```bash
rtk init -g --uninstall
```

Binary uninstall only after explicit confirmation:

```bash
cargo uninstall rtk
```

### 16.4 Remove Caveman

Project managed scope:

```txt
1. Remove mansa Caveman managed block.
2. Remove `.agents/skills/caveman` only if lockfile-owned.
3. Do not delete upstream `--with-init` files unless lockfile-owned.
```

Native global scope:

```bash
npx -y github:JuliusBrussee/caveman -- --uninstall
```

Codex skills installed through skills CLI:

```bash
npx skills remove caveman
```

Rules:

```txt
- Always warn that global removal may affect other projects.
- Prefer upstream uninstall over manual deletion.
- If upstream uninstall does not remove repo-local rules, print a manual checklist.
```

---

## 17. Doctor Command

```bash
mansa doctor
mansa doctor --target opencode
mansa doctor --target codex
mansa doctor --pack superpowers
mansa doctor --pack hallmark
mansa doctor --token-reducer rtk
mansa doctor --token-reducer caveman
```

Doctor is not the old audit command. Doctor validates only mansa setup.

### 17.1 Doctor checklist

Project state:

```txt
[ ] project root resolved
[ ] mansa.config.json exists and is valid JSON
[ ] mansa.lock.json exists and is valid JSON
[ ] no ai-stack.* active state files are used
[ ] AGENTS.md exists if expected
[ ] mansa managed block is valid
[ ] `.agents/skills/` exists if packs are installed
```

OpenCode:

```txt
[ ] opencode binary exists if runtime proof requested
[ ] opencode.json exists if OpenCode target enabled
[ ] opencode.json is valid JSON
[ ] .opencode/agents exists
[ ] .opencode/commands exists
[ ] .opencode/plugins exists
[ ] .opencode/tools exists
[ ] .opencode/skills is not required for v1
[ ] Superpowers plugin entry exists if enabled
[ ] OpenCode can be launched/probed if the user requests runtime proof
```

Codex:

```txt
[ ] codex binary exists if runtime proof requested
[ ] .codex/config.toml exists if Codex target enabled
[ ] .codex/config.toml is parseable
[ ] .codex/skills is not required for v1
[ ] Codex can be launched/probed if the user requests runtime proof
```

Shared skills:

```txt
[ ] .agents/skills/using-superpowers/SKILL.md exists if Superpowers installed
[ ] .agents/skills/brainstorming/SKILL.md exists if Superpowers installed
[ ] .agents/skills/writing-plans/SKILL.md exists if Superpowers installed
[ ] .agents/skills/hallmark/SKILL.md exists if Hallmark installed
[ ] all SKILL.md frontmatter is valid
[ ] no duplicate generated skill folders
[ ] no nested `.agents/skills/superpowers/SKILL.md`
```

RTK:

```txt
[ ] rtk --version succeeds if enabled
[ ] rtk gain succeeds if enabled
[ ] rtk init --show succeeds or is clearly unsupported by the installed version
[ ] global files detected if global selected
[ ] project guidance/block detected if project selected
```

Caveman:

```txt
[ ] npx/node available if Caveman enabled
[ ] OpenCode Caveman native state detected if selected
[ ] Codex Caveman skill state detected if selected
[ ] project Caveman block detected if project-local selected
[ ] partial state reported clearly
```

Lockfile:

```txt
[ ] every locked file exists
[ ] every checksum matches or warns modified
[ ] managed blocks are present
[ ] no orphan lock entries
[ ] remove plan can be built from lockfile
```

### 17.2 Doctor exit codes

```txt
0 = OK
1 = warning only
2 = invalid config/state
3 = missing dependency
4 = source validation failed
5 = managed file conflict
6 = runtime proof failed
```

---

## 18. Status Command

```bash
mansa status
```

Example output:

```txt
mansa AI Kit

Project: /path/to/project
State:
- Config: mansa.config.json
- Lock: mansa.lock.json

Targets:
- OpenCode: installed
- Codex: installed

Shared skills:
- Root: .agents/skills

Packs:
- Superpowers: 14 skills installed
  - using-superpowers: ok
  - brainstorming: ok
  - writing-plans: ok
- Hallmark: ok

Token reducers:
- RTK: global valid, project guidance installed
- Caveman: OpenCode global installed, Codex missing, project local skipped

Warnings:
- opencode runtime proof not run
```

---

## 19. Dry Run

`--dry-run` must not write or mutate anything.

Allowed:

```txt
- read files
- parse configs
- check binary versions
- run safe read-only checks
- print planned file creates/updates/deletes
- print planned native commands without running them
```

Forbidden:

```txt
- cargo install
- npm install
- rtk init
- caveman install
- npx skills add
- write files
- delete files
- patch config
- write lockfile
```

Example output:

```txt
DRY RUN

Would create:
- mansa.config.json
- mansa.lock.json
- .agents/skills/brainstorming/SKILL.md
- .agents/skills/using-superpowers/SKILL.md
- .agents/skills/hallmark/SKILL.md
- .opencode/agents/example-agent.md
- .codex/config.toml

Would patch:
- AGENTS.md: add mansa managed block
- opencode.json: add superpowers plugin entry

Would run if not dry-run:
- cargo install --git https://github.com/rtk-ai/rtk
- rtk gain
- rtk init -g
- npx -y github:JuliusBrussee/caveman -- --only opencode

Skipped because already exists:
- .agents/skills/writing-plans/SKILL.md

Conflicts:
- none
```

---

## 20. Transaction and Rollback

Every write operation must be transactional.

Flow:

```txt
1. Build plan.
2. Validate dependencies.
3. Validate source.
4. Detect conflicts.
5. Create backup for files to patch.
6. Write temp files.
7. Move temp files atomically where possible.
8. Run post-write validators.
9. Write mansa.config.json.
10. Write mansa.lock.json last.
```

Backup path:

```txt
.mansa/backups/YYYYMMDD-HHMMSS/<relative-path>
```

Cache path:

```txt
.mansa/sources/<pack>/<ref>/
```

Rollback:

```txt
If any step fails before lockfile write:
- delete temp files
- delete newly created files from the current transaction
- restore patched files from backup
- do not write a success lockfile
- print failed step and next action
```

---

## 21. Cleanup Scope — Delete What Is Not Needed

### 21.1 Delete old commands

Delete if present:

```txt
src/commands/audit.ts
src/commands/docs.ts
src/commands/sync.ts
src/commands/switch.ts
src/commands/target.ts
src/commands/compose.ts
src/commands/generate.ts
src/commands/brainstorm.ts
```

Keep/create only:

```txt
src/commands/init.ts
src/commands/add.ts
src/commands/remove.ts
src/commands/doctor.ts
src/commands/status.ts
src/commands/rtk.ts
src/commands/caveman.ts
```

### 21.2 Delete old core modules

Delete if present:

```txt
src/audit/
src/compose/
src/composer/
src/brainstorm/
src/policy/
src/sync/
src/docs-sync/
src/generated-agents/
src/generated-skills/
```

### 21.3 Delete old packs

Delete all packs except:

```txt
rtk
caveman
superpowers
hallmark
```

Delete if present:

```txt
src/packs/taste-skill.ts
src/packs/ecc.ts
src/packs/codegraph.ts
src/packs/understand-anything.ts
src/packs/brainstorm.ts
src/packs/research.ts
src/packs/agentic.ts
```

### 21.4 Delete old architecture test fixtures

Delete completely:

```txt
tests/fixtures/*
tests/snapshots/*
tests/generated/*
tests/audit.*
tests/composer.*
tests/sync.*
```

### 21.5 Keep docs

Do not delete docs. Rewrite them.

Keep:

```txt
docs/
README.md
CHANGELOG.md
INSTALL.md if it exists
```

Rewrite docs to match v1:

```txt
docs/
├─ user/
│  ├─ quickstart.md
│  ├─ opencode.md
│  ├─ codex.md
│  ├─ packs.md
│  ├─ rtk.md
│  └─ caveman.md
├─ developer/
│  ├─ architecture.md
│  ├─ source-validation.md
│  ├─ mansa-config.md
│  ├─ mansa-lock.md
│  ├─ adapters.md
│  └─ writer-safety.md
└─ refactor/
   └─ v1-simplification-plan.md
```

---

## 22. New Source Architecture

Target architecture:

```txt
src/
├─ cli.ts
├─ commands/
│  ├─ init.ts
│  ├─ add.ts
│  ├─ remove.ts
│  ├─ doctor.ts
│  ├─ status.ts
│  ├─ rtk.ts
│  └─ caveman.ts
├─ core/
│  ├─ context.ts
│  ├─ paths.ts
│  ├─ detect.ts
│  ├─ prompts.ts
│  ├─ planner.ts
│  ├─ operations.ts
│  ├─ writer.ts
│  ├─ transaction.ts
│  ├─ rollback.ts
│  ├─ lockfile.ts
│  ├─ config.ts
│  ├─ managed-block.ts
│  ├─ source-lock.ts
│  ├─ source-cache.ts
│  ├─ validation.ts
│  ├─ shell.ts
│  └─ errors.ts
├─ adapters/
│  ├─ agents-md.ts
│  ├─ shared-skills.ts
│  ├─ opencode.ts
│  └─ codex.ts
├─ packs/
│  ├─ index.ts
│  ├─ rtk.ts
│  ├─ caveman.ts
│  ├─ superpowers.ts
│  └─ hallmark.ts
├─ templates/
│  ├─ agents-md/
│  │  └─ mansafara-block.md
│  ├─ opencode/
│  │  ├─ opencode.json
│  │  ├─ agents/example-agent.md
│  │  ├─ commands/example-command.md
│  │  ├─ plugins/example-plugin.ts
│  │  ├─ tools/example-tool.ts
│  │  └─ package.json
│  └─ codex/
│     ├─ config.toml
│     ├─ agents/example-agent.toml
│     └─ plugins/example/.codex-plugin/plugin.json
└─ source-lock.json
```

Pack interface:

```ts
export interface MansaPack {
  id: 'rtk' | 'caveman' | 'superpowers' | 'hallmark'
  scope: Array<'global' | 'project'>
  targets: Array<'opencode' | 'codex' | 'shared'>
  detect(ctx: MansaContext): Promise<DetectResult>
  validateSource(ctx: MansaContext): Promise<ValidationResult>
  plan(ctx: MansaContext): Promise<OperationPlan>
  apply(ctx: MansaContext, plan: OperationPlan): Promise<void>
  remove(ctx: MansaContext, plan: OperationPlan): Promise<void>
  doctor(ctx: MansaContext): Promise<DoctorResult>
}
```

---

## 23. Implementation Phases — Detailed, No Skips

### Phase 0 — Re-audit upstream docs before coding

Tasks:

```txt
[ ] Re-read RTK INSTALL.md.
[ ] Re-read Caveman INSTALL.md.
[ ] Re-read OpenCode skills/config/plugins docs.
[ ] Re-read Codex skills/config/CLI docs.
[ ] Re-read Superpowers OpenCode/Codex docs.
[ ] Re-read Superpowers `skills/` folder structure.
[ ] Re-read Hallmark README and `skills/hallmark` source.
[ ] Update src/source-lock.json if docs changed.
```

Done when:

```txt
[ ] Every install mode in code points to a source URL.
[ ] No implementation relies on guessed paths without fallback detection.
```

### Phase 1 — Cut old scope

Tasks:

```txt
[ ] Remove old commands.
[ ] Remove old core modules.
[ ] Remove old packs.
[ ] Remove old fixtures and snapshots.
[ ] Keep docs folder.
[ ] Ensure CLI no longer registers removed commands.
[ ] Run typecheck/build.
```

Done when:

```txt
[ ] `mansa --help` only shows v1 commands.
[ ] Import graph has no audit/composer/sync/target-switch references.
```

### Phase 2 — Rename state files

Tasks:

```txt
[ ] Add mansa.config.json reader/writer.
[ ] Add mansa.lock.json reader/writer.
[ ] Remove ai-stack references.
[ ] Add legacy ai-stack detection.
[ ] Add optional migration flow.
[ ] Add tests for migration/skip.
```

Done when:

```txt
[ ] Fresh init writes `mansa.config.json` and `mansa.lock.json` only.
[ ] Grep repo has no active `ai-stack` state output.
```

### Phase 3 — Core safety primitives

Tasks:

```txt
[ ] Implement project root resolver.
[ ] Implement path normalizer and path traversal guard.
[ ] Implement source cache.
[ ] Implement source validator.
[ ] Implement operation planner.
[ ] Implement dry-run renderer.
[ ] Implement transaction writer.
[ ] Implement backup and rollback.
[ ] Implement managed block updater.
[ ] Implement checksum function.
```

Done when:

```txt
[ ] Dry-run can show all planned actions without writes.
[ ] Rollback restores patched files after simulated failure.
[ ] Remove can build plan from lockfile only.
```

### Phase 4 — Shared skills adapter

Tasks:

```txt
[ ] Implement `.agents/skills/` writer.
[ ] Validate SKILL.md frontmatter.
[ ] Validate folder name equals frontmatter name.
[ ] Copy references/assets/scripts safely.
[ ] Reject symlinks by default.
[ ] Add duplicate skill detection.
[ ] Add nested Superpowers structure detection and warning.
```

Done when:

```txt
[ ] Hallmark writes `.agents/skills/hallmark/SKILL.md`.
[ ] Superpowers writes flat skill folders.
[ ] No `.opencode/skills/` or `.codex/skills/` created by default.
```

### Phase 5 — OpenCode adapter

Tasks:

```txt
[ ] Generate `.opencode/agents/`.
[ ] Generate `.opencode/commands/`.
[ ] Generate `.opencode/plugins/`.
[ ] Generate `.opencode/tools/`.
[ ] Generate `.opencode/package.json` if examples/local plugins are enabled.
[ ] Generate/patch `opencode.json`.
[ ] Merge Superpowers plugin entry safely.
[ ] Add OpenCode proof command renderer.
```

Done when:

```txt
[ ] Existing opencode.json is preserved.
[ ] Superpowers plugin entry is not duplicated.
[ ] OpenCode target can be verified independently.
```

### Phase 6 — Codex adapter

Tasks:

```txt
[ ] Generate `.codex/config.toml`.
[ ] Generate `.codex/agents/` example if examples are enabled.
[ ] Generate disabled plugin example if examples are enabled.
[ ] Do not generate `.codex/skills/` by default.
[ ] Add Codex proof command renderer.
```

Done when:

```txt
[ ] Codex target uses `.agents/skills/`.
[ ] Codex target can be verified independently with `codex exec`.
```

### Phase 7 — RTK pack

Tasks:

```txt
[ ] Implement RTK binary detection.
[ ] Implement `rtk gain` validation.
[ ] Implement cargo detection.
[ ] Implement cargo git install plan.
[ ] Implement global/project/both scope prompt.
[ ] Implement guarded project `rtk init` call after proof.
[ ] Implement RTK AGENTS.md guidance block.
[ ] Implement RTK remove flow.
[ ] Implement RTK doctor checks.
```

Done when:

```txt
[ ] RTK never installs via plain `cargo install rtk`.
[ ] RTK wrong binary is detected before init/install unless --force is used.
[ ] RTK proof commands are printed and doctor can run them.
```

### Phase 8 — Caveman pack

Tasks:

```txt
[ ] Implement npx detection before native Caveman install.
[ ] Implement Caveman list/dry-run planner.
[ ] Implement OpenCode native install command.
[ ] Implement Codex skills install command.
[ ] Implement project-local managed mode.
[ ] Implement global/project detection matrix.
[ ] Implement Next/Skip flow.
[ ] Implement Caveman remove flow.
[ ] Implement Caveman doctor checks.
```

Done when:

```txt
[ ] Existing Caveman target is detected and not reinstalled by default.
[ ] User can skip Caveman and continue project setup.
[ ] Caveman proof commands are printed and doctor can run applicable ones.
```

### Phase 9 — Superpowers pack

Tasks:

```txt
[ ] Fetch/cache source.
[ ] Read source `skills/` directory.
[ ] Validate all child skill folders.
[ ] Copy flat child skill folders to `.agents/skills/`.
[ ] Add/update OpenCode plugin entry if target OpenCode and plugin mode is enabled.
[ ] Add lockfile entries for every generated skill file.
[ ] Add remove support.
[ ] Add doctor support.
```

Done when:

```txt
[ ] `using-superpowers`, `brainstorming`, and `writing-plans` exist flat under `.agents/skills/`.
[ ] No `superpowers/SKILL.md` generated.
```

### Phase 10 — Hallmark pack

Tasks:

```txt
[ ] Fetch/cache source.
[ ] Validate `skills/hallmark/SKILL.md`.
[ ] Validate/copy `references/`.
[ ] Write `.agents/skills/hallmark/`.
[ ] Add lockfile entries.
[ ] Add remove support.
[ ] Add doctor support.
```

Done when:

```txt
[ ] Hallmark works as a shared `.agents` skill for both OpenCode and Codex.
[ ] No tool-local Hallmark copy generated by default.
```

### Phase 11 — Commands integration

Tasks:

```txt
[ ] Implement init orchestration.
[ ] Implement add command.
[ ] Implement remove command.
[ ] Implement doctor command.
[ ] Implement status command.
[ ] Add consistent exit codes.
[ ] Add logging/output format.
```

Done when:

```txt
[ ] All relevant commands support --dry-run.
[ ] All commands are idempotent.
[ ] All commands handle existing setup safely.
```

### Phase 12 — Tests

New tests:

```txt
tests/
├─ init-opencode.test.ts
├─ init-codex.test.ts
├─ init-both.test.ts
├─ state-files.test.ts
├─ shared-skills.test.ts
├─ superpowers-flat-skills.test.ts
├─ hallmark-shared-skill.test.ts
├─ add-remove-pack.test.ts
├─ rtk-flow.test.ts
├─ caveman-flow.test.ts
├─ doctor.test.ts
├─ lockfile.test.ts
├─ managed-block.test.ts
├─ dry-run.test.ts
├─ conflict.test.ts
└─ rollback.test.ts
```

Required test cases:

```txt
[ ] Fresh init OpenCode.
[ ] Fresh init Codex.
[ ] Fresh init both.
[ ] Re-run init does not duplicate.
[ ] Existing AGENTS.md is patched only inside managed block.
[ ] Existing opencode.json plugin merge is safe.
[ ] Invalid opencode.json fails safely.
[ ] Superpowers flat skills generated correctly.
[ ] Hallmark shared skill generated correctly.
[ ] No `.opencode/skills` default pack output.
[ ] No `.codex/skills` default pack output.
[ ] RTK cargo missing flow fails with clear message.
[ ] RTK wrong binary flow fails before init.
[ ] Caveman existing partial state summarized.
[ ] Caveman skip/next continues project setup.
[ ] Remove only deletes lockfile-owned files.
[ ] Dry-run writes nothing.
[ ] Rollback restores patched files.
```

### Phase 13 — Docs rewrite

Tasks:

```txt
[ ] Rewrite README quickstart.
[ ] Rewrite docs/user/opencode.md.
[ ] Rewrite docs/user/codex.md.
[ ] Rewrite docs/user/packs.md.
[ ] Rewrite docs/user/rtk.md.
[ ] Rewrite docs/user/caveman.md.
[ ] Rewrite docs/developer/architecture.md.
[ ] Add docs/developer/mansa-config.md.
[ ] Add docs/developer/mansa-lock.md.
[ ] Add docs/developer/source-validation.md.
```

Done when:

```txt
[ ] Docs no longer mention ai-stack files.
[ ] Docs no longer mention old audit/composer/sync features as active.
[ ] Docs explain `.agents/skills/` as the canonical skill root.
```

### Phase 14 — Final manual verification

Run in a temporary project:

```bash
mkdir /tmp/mansa-v1-check
cd /tmp/mansa-v1-check
git init
mansa init --target both --packs superpowers,hallmark --dry-run
mansa init --target both --packs superpowers,hallmark --skip-token-reducer --yes
mansa doctor
mansa status
mansa remove hallmark --dry-run
mansa remove hallmark --yes
mansa doctor
```

Optional runtime proofs if tools are installed:

```bash
opencode run --print-logs "Tell me about your superpowers"
codex exec --cd . "Confirm whether using-superpowers and hallmark are visible as project skills. Do not edit files."
```

Verified in this working tree:

```txt
[ ] Temp-project smoke ran with built dist/cli.js.
[ ] mansa --help showed v1 commands including list.
[ ] mansa list --json returned v1 targets, packs, token reducers, and scopes.
[ ] init --dry-run wrote nothing.
[ ] init --target both --packs superpowers,hallmark --skip-token-reducer --yes completed.
[ ] doctor completed with only expected unpinned source-ref warnings after Hallmark removal.
[ ] status --json reported opencode,codex, installed packs, token reducers, managed file count, and generatedAt.
[ ] remove hallmark --dry-run wrote nothing.
[ ] remove hallmark --yes removed only lockfile-owned Hallmark files.
[ ] init --token-reducers rtk,caveman --dry-run showed full native commands and ran no installers.
[ ] init --token-reducers rtk,caveman --yes --no-install wrote managed project files and skipped all native installers.
```

---

## 24. Global Acceptance Criteria

The refactor is complete only if every box passes.

### 24.1 Scope and cleanup

```txt
[ ] No active audit command.
[ ] No active composer command.
[ ] No active sync command.
[ ] No active target switcher command.
[ ] Old generated agents removed.
[ ] Old generated skills removed.
[ ] Old test fixtures removed completely.
[ ] Docs retained and rewritten.
```

### 24.2 State files

```txt
[ ] Fresh init creates `mansa.config.json`.
[ ] Fresh init creates `mansa.lock.json`.
[ ] Fresh init does not create `ai-stack.config.json`.
[ ] Fresh init does not create `ai-stack.lock.json`.
[ ] Legacy ai-stack files are detected and migrated/skipped safely.
```

### 24.3 Shared skills

```txt
[ ] `.agents/skills/` is the canonical skill root.
[ ] OpenCode uses shared `.agents/skills/`.
[ ] Codex uses shared `.agents/skills/`.
[ ] No default `.opencode/skills/<pack>` output.
[ ] No default `.codex/skills/<pack>` output.
```

### 24.4 Superpowers

```txt
[ ] Superpowers flat skill folders exist.
[ ] `.agents/skills/using-superpowers/SKILL.md` exists.
[ ] `.agents/skills/brainstorming/SKILL.md` exists.
[ ] `.agents/skills/writing-plans/SKILL.md` exists.
[ ] No `.agents/skills/superpowers/SKILL.md`.
[ ] OpenCode plugin entry merged if selected.
[ ] Remove deletes only lockfile-owned Superpowers files.
```

### 24.5 Hallmark

```txt
[ ] `.agents/skills/hallmark/SKILL.md` exists.
[ ] Hallmark references copied if present.
[ ] Hallmark is not duplicated to tool-local skills by default.
[ ] Remove deletes only lockfile-owned Hallmark files.
```

### 24.6 RTK

```txt
[ ] `cargo --version` checked before install if RTK is missing.
[ ] RTK install uses `cargo install --git https://github.com/rtk-ai/rtk`.
[ ] Plain `cargo install rtk` is not used.
[ ] `rtk gain` is required proof.
[ ] `rtk init` runs only after proof succeeds.
[ ] Global RTK structure is detected.
[ ] Project RTK guidance is clear and not falsely called an OpenCode/Codex native plugin.
[ ] RTK uninstall path documented and guarded.
```

### 24.7 Caveman

```txt
[ ] npx checked before native install.
[ ] Caveman detection matrix shows OpenCode global/project and Codex global/project.
[ ] Already-installed Caveman locations are skipped by default.
[ ] Next/Skip exists even if Caveman detection finds existing setup.
[ ] OpenCode native command available.
[ ] Codex skills command available.
[ ] Project-local managed mode available.
[ ] Caveman uninstall path documented and guarded.
```

### 24.8 OpenCode

```txt
[ ] `.opencode/agents/` exists if OpenCode target selected.
[ ] `.opencode/commands/` exists if OpenCode target selected.
[ ] `.opencode/plugins/` exists if OpenCode target selected.
[ ] `.opencode/tools/` exists if OpenCode target selected.
[ ] `opencode.json` valid.
[ ] Existing `opencode.json` not overwritten.
[ ] OpenCode proof command can be run independently if binary installed.
```

### 24.9 Codex

```txt
[ ] `.codex/config.toml` exists if Codex target selected.
[ ] `.codex/skills/` is not required/default.
[ ] Codex project skills are discovered through `.agents/skills/`.
[ ] Codex proof command can be run independently if binary installed.
```

### 24.10 Safety

```txt
[ ] `mansa init --dry-run` writes nothing.
[ ] `mansa remove --dry-run` deletes nothing.
[ ] `--yes` never overwrites unmanaged conflict.
[ ] Rollback works on simulated failure.
[ ] Lockfile owns all generated files.
[ ] Remove uses lockfile only.
[ ] Doctor reports missing/partial/invalid states clearly.
```

---

## 25. Manual Proof Commands Summary

These commands should be printed by `mansa doctor --show-proof` or the final init summary.

### OpenCode

```bash
opencode --version
node -e "JSON.parse(require('fs').readFileSync('opencode.json','utf8')); console.log('opencode.json ok')"
opencode run --print-logs "List available project skills. Do not edit files."
opencode run --print-logs "Tell me about your superpowers"
```

### Codex

```bash
codex --version
codex doctor
codex exec --cd . "Confirm whether using-superpowers and hallmark are visible as project skills. Do not edit files."
```

### RTK

```bash
rtk --version
rtk gain
rtk init --show
rtk ls .
rtk git status
```

### Caveman

```bash
npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode
npx -y github:JuliusBrussee/caveman -- --list
npx skills add JuliusBrussee/caveman -a codex
npx skills remove caveman
```

### Mansafara

```bash
mansa init --target both --packs superpowers,hallmark --dry-run
mansa init --target both --packs superpowers,hallmark --skip-token-reducer --yes
mansa doctor
mansa status
mansa remove superpowers --dry-run
mansa remove hallmark --dry-run
```

---

## 26. Final Rule

No implementation may only look correct from terminal output without validation.

If a dependency is missing, source is invalid, config has conflicts, native installer fails, or proof command fails:

```txt
1. Fail clearly.
2. Do not write a success lockfile.
3. Roll back every transactional change. 
4. Show the next action the user can run.
5. Do not claim setup succeeded.
```

mansa v1 is complete only if setup can be:

```txt
- installed,
- checked,
- re-run,
- proved,
- and removed
```

without damaging user files and without bringing back old unnecessary features.
