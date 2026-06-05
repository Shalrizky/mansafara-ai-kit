# Mansafara CLI UX PRD

Status: Draft for implementation  
Owner: Mansafara AI Kit  
Scope: CLI command design, interactive flow, validation display, duplicate handling, loading states, file-change preview, and acceptance criteria  
Related plan: `PLAN.md`

---

## 1. Purpose

This PRD defines the CLI experience for Mansafara AI Kit after the v1 simplification refactor.

The CLI must not behave like a blind generator. It must behave like a safe project setup assistant:

1. Scan first.
2. Show what already exists.
3. Ask the user what they want.
4. Detect duplicates.
5. Give choices for every duplicate or conflict.
6. Preview planned changes.
7. Execute with visible progress.
8. Print proof that OpenCode, Codex, RTK, and Caveman setup can be validated.
9. Never overwrite user files silently.

The default entry point is still:

```bash
mansa init
```

But `mansa init` must be interactive. It must not immediately generate everything.

---

## 2. Product goals

### 2.1 Primary goals

- Provide a clear interactive setup flow for OpenCode and Codex.
- Support shared skills through `.agents/skills`.
- Support only these v1 packs:
  - RTK
  - Caveman
  - Superpowers
  - Hallmark
- Support RTK and Caveman as the only global-capable setups.
- Support Superpowers and Hallmark as project-level only.
- Support OpenCode, Codex, or both.
- Detect existing setup before writing.
- Give user choices for every duplicate, conflict, or already-installed state.
- Provide visible validation, loading, file-change summary, and proof commands.

### 2.2 Non-goals

- No audit command for code quality.
- No brainstorm agents.
- No generic agent generation.
- No hidden global setup except RTK and Caveman when explicitly selected.
- No automatic destructive overwrite.
- No auto-removal of user files that are not tracked in `mansa.lock.json`.
- No multi-pack marketplace system in v1.

---

## 3. Naming rules

The old internal names must be removed:

```txt
ai-stack.config.json
ai-stack.lock.json
```

Use only:

```txt
mansa.config.json
mansa.lock.json
```

Any command, docs, tests, fixtures, and source code that still references `ai-stack` must be renamed or deleted.

---

## 4. CLI package name and executable

The executable should be:

```bash
mansa
```

Optional alias:

```bash
mansafara
```

The docs should consistently use `mansa`.

---

## 5. Command matrix

### 5.1 Required commands

```bash
mansa init
mansa add <pack>
mansa remove <pack>
mansa doctor
mansa status
mansa list
```

### 5.2 Optional but recommended commands

```bash
mansa update <pack>
mansa repair
mansa explain
```

### 5.3 Command responsibilities

| Command | Purpose | Interactive by default | Writes files |
|---|---|---:|---:|
| `mansa init` | Full guided setup | Yes | Yes |
| `mansa add <pack>` | Add a pack to existing project | Yes if conflict | Yes |
| `mansa remove <pack>` | Remove managed pack files safely | Yes | Yes |
| `mansa doctor` | Validate current setup | No | No |
| `mansa status` | Show installed targets, packs, and health | No | No |
| `mansa list` | Show available targets/packs/scopes | No | No |
| `mansa update <pack>` | Update managed pack files | Yes if conflict | Yes |
| `mansa repair` | Recreate missing managed files | Yes | Yes |
| `mansa explain` | Explain what Mansafara controls | No | No |

---

## 6. Global flags

Every write command must support:

```bash
--dry-run
--yes
--force
--cwd <path>
--verbose
--json
--no-install
```

### 6.1 Flag behavior

| Flag | Behavior |
|---|---|
| `--dry-run` | Scan, validate, and show planned changes. Do not write files or run install commands. |
| `--yes` | Use safe defaults. Never overwrite unmanaged files. Never run destructive removal. |
| `--force` | Allow replacement of unmanaged files, but only with backup. |
| `--cwd <path>` | Run against a specific project directory. |
| `--verbose` | Show command output, source paths, stack traces, and validation details. |
| `--json` | Print machine-readable result for automation. |
| `--no-install` | Generate config/files only. Do not run external install commands. |

### 6.2 Safe default rule

`--yes` must choose the safest non-destructive option.

Examples:

```txt
Existing unmanaged file found:
--yes chooses SKIP, not REPLACE.

Existing managed block found:
--yes chooses UPDATE MANAGED BLOCK.

Existing pack already installed:
--yes chooses SKIP or UPDATE ONLY MANAGED FILES, never reinstall blindly.

Global RTK found:
--yes chooses USE EXISTING, not uninstall/reinstall.
```

---

## 7. Interactive UI principles

### 7.1 CLI tone

The CLI should be clean, direct, and confidence-building.

Use consistent symbols:

```txt
✔ success
● active step
○ selectable option
▲ warning
✖ error
ℹ info
```

Do not overuse emoji. Symbols are enough.

### 7.2 Recommended prompt types

| Prompt type | Use case |
|---|---|
| `select` | Pick one target/scope/action |
| `multiselect` | Pick packs or tools |
| `confirm` | Confirm write/removal |
| `text` | Optional custom path |
| `spinner` | Scan, install, validate |
| `task list` | Multi-step progress |

### 7.3 Recommended CLI library

Prefer a modern terminal prompt library that supports:

- intro/outro
- select
- multiselect
- confirm
- spinner
- cancel handling
- clean terminal rendering

Candidate: `@clack/prompts`.

The implementation may choose another library, but the UI behavior in this PRD must remain the same.

---

## 8. Default `mansa init` interactive flow

### 8.1 Full flow overview

```txt
mansa init
│
├─ Step 1: Intro
├─ Step 2: Project root detection
├─ Step 3: Environment scan
├─ Step 4: Existing Mansafara detection
├─ Step 5: Token reducer setup selection
│  ├─ RTK
│  ├─ Caveman
│  ├─ Both
│  └─ Skip / Next
├─ Step 6: Token reducer scope selection
│  ├─ Global
│  ├─ Project
│  └─ Both
├─ Step 7: AI tool target selection
│  ├─ OpenCode
│  ├─ Codex
│  └─ Both
├─ Step 8: Project pack selection
│  ├─ Superpowers
│  └─ Hallmark
├─ Step 9: Duplicate/conflict resolution
├─ Step 10: File-change preview
├─ Step 11: Confirmation
├─ Step 12: Execution with loading states
├─ Step 13: Validation proof
└─ Step 14: Final summary
```

### 8.2 Step 1: Intro

Example:

```txt
Mansafara AI Kit

Setup OpenCode and Codex with shared project skills.
No files will be changed until you confirm the plan.
```

### 8.3 Step 2: Project root detection

Mansafara must detect:

```txt
- current working directory
- git root
- package manager files
- existing AGENTS.md
- existing .agents/
- existing .opencode/
- existing .codex/
- existing mansa.config.json
- existing mansa.lock.json
```

Example output:

```txt
● Detecting project root
✔ Project root: C:\Users\shal\project\mansafara-ai-kit
✔ Git repository detected
```

If no git root is found:

```txt
▲ No git repository detected.
Use current directory as project root?

○ Yes, use current directory
○ Enter another path
○ Cancel
```

### 8.4 Step 3: Environment scan

Scan tools:

```txt
node
npm
npx
git
opencode
codex
cargo
rtk
```

Do not fail immediately unless the selected path requires the missing tool.

Example:

```txt
Environment

✔ Node.js: v22.11.0
✔ npm: 10.9.0
✔ npx: available
✔ git: available
▲ cargo: not found
○ rtk: not found
✔ opencode: available
✔ codex: available
```

If user later selects RTK and Cargo is missing:

```txt
RTK requires Cargo for the selected install method.

○ Skip RTK and continue
○ Open manual instruction and stop
○ Cancel setup
```

Mansafara must not continue RTK install if Cargo is missing.

### 8.5 Step 4: Existing Mansafara detection

Detect:

```txt
mansa.config.json
mansa.lock.json
AGENTS.md managed block
generated files listed in mansa.lock.json
```

If previous setup exists:

```txt
Existing Mansafara setup found.

Targets:
✔ OpenCode
✔ Codex

Packs:
✔ Superpowers
✔ Hallmark

What do you want to do?

○ Continue and update setup
○ Add missing tools or packs
○ Validate only
○ Skip to project setup
○ Cancel
```

There must always be a "continue / next" option. Existing RTK/Caveman setup must not block project setup.

---

## 9. Token reducer setup UX

Only RTK and Caveman are token reducers in v1.

### 9.1 Token reducer selection

Prompt:

```txt
Do you want token reduction setup?

◉ RTK
◉ Caveman
○ Both
○ Skip / Next
```

Better implementation: use multiselect:

```txt
Select token reducers

◻ RTK
◻ Caveman
```

If none selected, continue to AI tool target selection.

### 9.2 Scope selection

RTK and Caveman may be installed globally and/or project-level.

Prompt:

```txt
Where should token reducers be configured?

○ Project only
○ Global only
○ Both global and project
```

Rules:

```txt
- Global setup is allowed only for RTK and Caveman.
- Superpowers and Hallmark are project-only.
- If global exists, show it.
- If project exists, show it.
- If both exist, ask whether to skip, update, reinstall, or continue.
```

---

## 10. RTK CLI UX

### 10.1 RTK source behavior

Mansafara must use the RTK upstream install method defined in the refactor plan.

Preferred install command for Cargo mode:

```bash
cargo install --git https://github.com/rtk-ai/rtk
```

Reason: `cargo install rtk` can install the wrong package because another package with the same name may exist.

### 10.2 RTK detection

Run:

```bash
rtk --version
rtk gain
```

Detection result matrix:

| Condition | Meaning | CLI action |
|---|---|---|
| `rtk` missing | RTK not installed | Offer install if Cargo exists |
| `rtk --version` works and `rtk gain` works | Correct RTK installed | Offer use existing / init selected scope |
| `rtk --version` works but `rtk gain` fails | Wrong RTK or broken RTK | Warn and offer reinstall via Git source |
| Cargo missing | Cannot install via Cargo | Ask user to install Cargo first or skip RTK |

### 10.3 RTK install prompt

If RTK missing and Cargo exists:

```txt
RTK is not installed.

Install RTK using:
cargo install --git https://github.com/rtk-ai/rtk

○ Install RTK
○ Skip RTK and continue
○ Cancel
```

### 10.4 RTK wrong-package prompt

If `rtk gain` fails:

```txt
An `rtk` binary exists, but `rtk gain` failed.
This usually means the wrong RTK package or a broken install.

Choose an action:

○ Use existing anyway
○ Reinstall RTK from Git source
○ Skip RTK
○ Cancel
```

If reinstall is selected:

```txt
Mansafara will run:
cargo install --git https://github.com/rtk-ai/rtk --force

Continue?

○ Yes
○ No
```

### 10.5 RTK init commands

After RTK install/detection succeeds, run native RTK init depending on selected target.

For Codex global:

```bash
rtk init -g --codex
```

For general global default where supported:

```bash
rtk init -g
```

For other supported agent-specific init, use the RTK agent flag from pack metadata.

Mansafara must not guess unsupported RTK flags. The RTK integration must define allowed native command mappings.

### 10.6 RTK project structure

RTK is a command/hook/plugin setup. It is not a shared `.agents/skills` pack.

Mansafara-owned project files for RTK:

```txt
project/
├─ AGENTS.md                 # managed block says RTK is enabled and how to test it
├─ mansa.config.json          # selected RTK scopes and target tools
└─ mansa.lock.json            # RTK install proof, command mapping, timestamp
```

RTK must not be installed as:

```txt
.agents/skills/rtk/
.opencode/skills/rtk/
.codex/skills/rtk/
```

unless upstream RTK explicitly introduces a skill format in the future.

### 10.7 RTK global structure

Mansafara must not invent a global RTK folder.

Expected global proof:

```txt
rtk binary exists in PATH
rtk --version works
rtk gain works
native RTK init completed for selected tool
```

If a global Mansafara state file is needed, it may live in:

```txt
~/.mansa/state.json
```

But global state is optional and must never be required for project setup.

### 10.8 RTK loading output

Example:

```txt
● Installing RTK from Git source
✔ RTK installed

● Validating RTK
✔ rtk --version
✔ rtk gain

● Initializing RTK for Codex
✔ rtk init -g --codex
```

### 10.9 RTK acceptance criteria

RTK is considered installed only if:

```bash
rtk --version
rtk gain
```

both pass.

RTK is considered initialized only if:

```txt
- selected native init command exits successfully
- mansa.lock.json records the selected target/scope
- mansa doctor reports RTK as valid
```

---

## 11. Caveman CLI UX

### 11.1 Caveman source behavior

Caveman supports native per-agent installation paths.

For OpenCode, use:

```bash
npx -y github:JuliusBrussee/caveman -- --only opencode
```

For Codex CLI, use:

```bash
npx skills add JuliusBrussee/caveman -a codex
```

For native preview where supported:

```bash
npx -y github:JuliusBrussee/caveman -- --dry-run
```

Mansafara should prefer per-agent install commands instead of the all-agent installer unless the user explicitly selects global auto-detect mode.

### 11.2 Caveman detection

Detect per selected tool and scope.

Project-level detection should check:

```txt
project/
├─ AGENTS.md
├─ .agents/skills/caveman/
├─ .opencode/
├─ .codex/
└─ mansa.lock.json
```

Global detection should check resolved global tool locations:

```txt
~/.agents/skills/caveman/
~/.config/opencode/
~/.codex/
```

Do not hard-fail if a global config path does not exist. Report as missing.

### 11.3 Caveman install target prompt

If both OpenCode and Codex are selected:

```txt
Install Caveman for which tools?

◻ OpenCode
◻ Codex
```

If a target already has Caveman:

```txt
Caveman already exists for OpenCode project.

Choose an action:

○ Skip existing OpenCode setup
○ Update managed Caveman files
○ Reinstall Caveman for OpenCode
○ Disable project Caveman and use global
○ Show detected files
○ Cancel
```

### 11.4 Duplicate behavior for Caveman

If Caveman exists globally and user selects project install:

```txt
Caveman already exists globally for Codex.
Project install is still allowed.

Choose behavior:

○ Install project Caveman too
○ Use global Caveman only
○ Disable global reference for this project where supported
○ Skip Caveman
```

If Caveman exists in both global and project:

```txt
Caveman exists in both global and project scope.

Choose priority:

○ Keep both
○ Prefer project
○ Prefer global
○ Disable one
○ Cancel
```

Mansafara must not silently disable global or project Caveman.

### 11.5 Caveman project structure

Caveman can be native-installed per tool, but Mansafara must still track the project decision.

Mansafara-owned project files:

```txt
project/
├─ AGENTS.md
├─ mansa.config.json
└─ mansa.lock.json
```

If Mansafara uses shared project skill fallback:

```txt
project/
└─ .agents/
   └─ skills/
      └─ caveman/
         └─ SKILL.md
```

If native OpenCode installer writes OpenCode-specific files, Mansafara must detect and record them, but only remove them later if they are listed in `mansa.lock.json`.

### 11.6 Caveman global structure

Global Caveman should be treated as upstream-owned unless installed by Mansafara with a tracked proof entry.

Possible locations:

```txt
~/.agents/skills/caveman/
~/.config/opencode/
~/.codex/
```

Mansafara must record global Caveman install proof in optional global state only if it performed the install.

### 11.7 Caveman loading output

Example:

```txt
● Previewing Caveman install
✔ Caveman supports selected target: OpenCode

● Installing Caveman for OpenCode
✔ npx -y github:JuliusBrussee/caveman -- --only opencode

● Installing Caveman for Codex
✔ npx skills add JuliusBrussee/caveman -a codex
```

### 11.8 Caveman acceptance criteria

Caveman is considered installed only if at least one selected proof passes:

```txt
- native install command exits successfully
- expected skill/config path exists
- AGENTS.md contains Caveman managed reference when project-level install is selected
- mansa.lock.json records Caveman target/scope
- mansa doctor reports Caveman as valid
```

Mansafara must display the exact proof used.

Example:

```txt
Caveman proof:
✔ OpenCode command completed
✔ Project AGENTS.md updated
✔ mansa.lock.json recorded caveman/opencode/project
```

---

## 12. AI tool target selection

Prompt:

```txt
Select AI tools for this project

◻ OpenCode
◻ Codex
```

Rules:

```txt
- At least one target must be selected.
- OpenCode target writes OpenCode config only.
- Codex target writes Codex config only.
- Shared skills always go to .agents/skills.
- Target-specific configs must reference/use shared skills where appropriate.
```

---

## 13. Project pack selection

Prompt:

```txt
Select project packs

◻ Superpowers
◻ Hallmark
```

Rules:

```txt
- Superpowers is project-level only.
- Hallmark is project-level only.
- Both install into .agents/skills.
- Do not create .opencode/skills/<pack> by default.
- Do not create .codex/skills/<pack> by default.
```

---

## 14. Shared skills structure

Shared skill root:

```txt
project/
└─ .agents/
   └─ skills/
      ├─ brainstorming/
      │  └─ SKILL.md
      ├─ using-superpowers/
      │  └─ SKILL.md
      ├─ writing-plans/
      │  └─ SKILL.md
      ├─ executing-plans/
      │  └─ SKILL.md
      └─ hallmark/
         ├─ SKILL.md
         └─ references/
```

### 14.1 Superpowers rule

Superpowers must not be installed as:

```txt
.agents/skills/superpowers/SKILL.md
```

Instead, copy or install the actual Superpowers skills as flat skill directories:

```txt
.agents/skills/brainstorming/
.agents/skills/using-superpowers/
.agents/skills/writing-plans/
.agents/skills/executing-plans/
...
```

The exact skill list must be read from the upstream Superpowers source at install time or from a pinned internal manifest.

### 14.2 Hallmark rule

Hallmark should be installed as one skill:

```txt
.agents/skills/hallmark/
├─ SKILL.md
└─ references/
```

For OpenCode, Hallmark uses the "Other / universal skill" path through `.agents/skills`.

For Codex, Hallmark also works through `.agents/skills`.

---

## 15. OpenCode CLI UX

### 15.1 OpenCode structure

When OpenCode is selected, create only missing structure:

```txt
project/
├─ opencode.json
└─ .opencode/
   ├─ agents/
   ├─ commands/
   ├─ plugins/
   ├─ tools/
   └─ package.json
```

Do not create `.opencode/skills` for Superpowers/Hallmark by default. Shared skills live in `.agents/skills`.

### 15.2 OpenCode duplicate checks

Check:

```txt
opencode.json
.opencode/agents/
.opencode/commands/
.opencode/plugins/
.opencode/tools/
.opencode/package.json
```

If `opencode.json` exists:

```txt
Existing opencode.json found.

Mansafara needs to patch:
- plugin entry for Superpowers if selected
- skill permissions if required
- managed metadata if required

Choose an action:

○ Merge safe changes
○ Show diff first
○ Skip opencode.json
○ Backup and replace
○ Cancel
```

Backup and replace requires explicit confirmation or `--force`.

### 15.3 OpenCode validation proof

OpenCode target is valid if:

```txt
- opencode.json is valid JSON
- .opencode/ exists
- required subfolders exist or are intentionally skipped
- .agents/skills contains selected shared skills
- mansa.lock.json records target=opencode
```

Optional proof command:

```bash
opencode --version
```

If available, `mansa doctor` may also print:

```txt
OpenCode:
✔ opencode command found
✔ opencode.json valid
✔ shared skills found in .agents/skills
```

---

## 16. Codex CLI UX

### 16.1 Codex structure

When Codex is selected, create only missing structure:

```txt
project/
└─ .codex/
   ├─ config.toml
   ├─ agents/
   └─ plugins/
```

Shared skills still live in:

```txt
project/.agents/skills/
```

Do not create `.codex/skills` for Superpowers/Hallmark by default.

### 16.2 Codex duplicate checks

Check:

```txt
.codex/config.toml
.codex/agents/
.codex/plugins/
AGENTS.md
.agents/skills/
```

If `.codex/config.toml` exists:

```txt
Existing .codex/config.toml found.

Choose an action:

○ Keep existing and add missing managed section
○ Show diff first
○ Skip Codex config
○ Backup and replace
○ Cancel
```

### 16.3 Codex validation proof

Codex target is valid if:

```txt
- .codex/config.toml exists or is intentionally skipped
- .agents/skills contains selected shared skills
- AGENTS.md managed block exists
- mansa.lock.json records target=codex
```

Optional proof command:

```bash
codex --version
```

If available, `mansa doctor` may also print:

```txt
Codex:
✔ codex command found
✔ .codex/config.toml valid
✔ shared skills found in .agents/skills
```

---

## 17. AGENTS.md UX

### 17.1 AGENTS.md creation

If `AGENTS.md` does not exist:

```txt
AGENTS.md not found.

Create AGENTS.md with Mansafara managed block?

○ Create
○ Skip
○ Cancel
```

### 17.2 AGENTS.md update

If `AGENTS.md` exists and contains Mansafara block:

```txt
Existing Mansafara block found in AGENTS.md.

○ Update managed block
○ Show diff
○ Skip
○ Cancel
```

If `AGENTS.md` exists without Mansafara block:

```txt
Existing AGENTS.md found.

Mansafara will append a managed block without changing your existing content.

○ Append managed block
○ Show preview
○ Skip
○ Cancel
```

### 17.3 Managed block format

```md
<!-- mansa:start -->
## Mansafara AI Kit

Targets:
- OpenCode
- Codex

Shared skills:
- .agents/skills

Installed packs:
- Superpowers
- Hallmark

Token reducers:
- RTK
- Caveman

Rules:
- Do not overwrite user configuration outside managed blocks.
- Prefer shared repo skills from .agents/skills.
<!-- mansa:end -->
```

---

## 18. Duplicate and conflict handling

### 18.1 Required rule

Every duplicate must produce a choice.

No silent overwrite.

No silent delete.

No silent disable.

No silent reinstall.

### 18.2 Duplicate types

| Duplicate type | Example | Required prompt |
|---|---|---|
| Managed file exists | `mansa.lock.json` owns file | update / skip / diff |
| Unmanaged file exists | `.codex/config.toml` exists but not tracked | merge / backup replace / skip / diff / cancel |
| Same skill exists | `.agents/skills/hallmark` exists | update / skip / backup replace / import / cancel |
| Global and project both exist | Caveman global and project | keep both / prefer project / prefer global / disable one / cancel |
| Plugin entry exists | `opencode.json` already has Superpowers plugin | keep / update / remove duplicate / cancel |
| Broken install | `rtk --version` works but `rtk gain` fails | reinstall / skip / use anyway / cancel |

### 18.3 Standard duplicate prompt

```txt
Duplicate detected: .agents/skills/hallmark

Status:
- Exists on disk
- Not tracked in mansa.lock.json
- Contains SKILL.md
- Source may be user-managed

Choose an action:

○ Skip this skill
○ Import as managed
○ Backup and replace
○ Show diff
○ Cancel setup
```

### 18.4 Import as managed

`Import as managed` means:

```txt
- Do not change file content immediately.
- Add file hash and path to mansa.lock.json.
- Future updates can modify it only after user confirmation.
```

### 18.5 Backup and replace

Backup path format:

```txt
.mansa/backups/YYYYMMDD-HHMMSS/<relative-path>
```

Example:

```txt
.mansa/backups/20260605-001530/.agents/skills/hallmark/SKILL.md
```

Mansafara must print backup paths after execution.

---

## 19. File-change preview

Before execution, Mansafara must show planned changes.

Example:

```txt
Planned changes

CREATE  mansa.config.json
CREATE  mansa.lock.json
PATCH   AGENTS.md
CREATE  .agents/skills/brainstorming/SKILL.md
CREATE  .agents/skills/using-superpowers/SKILL.md
CREATE  .agents/skills/hallmark/SKILL.md
CREATE  .agents/skills/hallmark/references/*
PATCH   opencode.json
CREATE  .opencode/package.json
CREATE  .codex/config.toml
SKIP    .codex/plugins/                  already exists
```

Then ask:

```txt
Apply these changes?

○ Yes, apply
○ Show full diff
○ Save plan only
○ Cancel
```

`Save plan only` writes:

```txt
.mansa/last-plan.json
```

unless `--dry-run` is active. In `--dry-run`, it only prints.

---

## 20. Loading and progress UI

### 20.1 Execution must use task progress

Example:

```txt
● Writing project files
✔ Created mansa.config.json
✔ Created mansa.lock.json
✔ Patched AGENTS.md

● Installing Superpowers shared skills
✔ Installed 8 skills into .agents/skills

● Installing Hallmark
✔ Installed hallmark skill and references

● Patching OpenCode
✔ Updated opencode.json

● Validating setup
✔ OpenCode target valid
✔ Codex target valid
✔ Shared skills valid
```

### 20.2 Long-running external commands

When running external commands:

```txt
● Running: cargo install --git https://github.com/rtk-ai/rtk
```

In normal mode, hide noisy output unless failure happens.

In `--verbose`, stream full output.

On failure:

```txt
✖ RTK install failed

Command:
cargo install --git https://github.com/rtk-ai/rtk

Last output:
<last 30 lines>

Choose an action:

○ Retry
○ Skip RTK and continue
○ Show full output
○ Cancel
```

---

## 21. Dry-run behavior

`--dry-run` must run:

```txt
- project detection
- environment scan
- duplicate detection
- validation
- planned file change generation
```

`--dry-run` must not run:

```txt
- cargo install
- npx install
- file writes
- file deletion
- backups
- config patching
```

Example:

```bash
mansa init --dry-run
```

Output:

```txt
DRY RUN MODE

No files will be changed.
No install commands will be executed.

Planned changes:
CREATE  mansa.config.json
PATCH   AGENTS.md
CREATE  .agents/skills/hallmark/SKILL.md
PATCH   opencode.json
```

---

## 22. Non-interactive mode

### 22.1 Required flags for automation

Automation should use:

```bash
mansa init \
  --target both \
  --packs superpowers,hallmark \
  --token-reducer rtk,caveman \
  --rtk-scope project \
  --caveman-scope project \
  --yes
```

### 22.2 Missing required decision

If a required decision cannot be safely inferred:

```txt
✖ Cannot continue in non-interactive mode.

Reason:
Existing unmanaged .agents/skills/hallmark was found.

Run interactively or pass:
--force
```

### 22.3 `--yes` with duplicates

`--yes` behavior:

```txt
Managed duplicate: update
Unmanaged duplicate: skip
Existing global RTK: use existing
Existing project Caveman: skip
Broken RTK: skip and warn
```

`--force` behavior:

```txt
Unmanaged duplicate: backup and replace
Broken RTK: reinstall if safe
```

---

## 23. `mansa add <pack>`

### 23.1 Syntax

```bash
mansa add superpowers
mansa add hallmark
mansa add rtk
mansa add caveman
```

### 23.2 Add flow

```txt
mansa add hallmark
│
├─ scan project
├─ detect selected targets from mansa.config.json
├─ ask target if missing
├─ detect duplicates
├─ preview file changes
├─ confirm
├─ install
└─ validate
```

### 23.3 If target is unknown

```txt
No Mansafara target found.

Install Hallmark for which tools?

◻ OpenCode
◻ Codex
```

### 23.4 If pack already exists

```txt
Hallmark already exists.

Choose an action:

○ Update Hallmark
○ Reinstall Hallmark after backup
○ Skip
○ Show installed files
○ Cancel
```

---

## 24. `mansa remove <pack>`

### 24.1 Syntax

```bash
mansa remove superpowers
mansa remove hallmark
mansa remove rtk
mansa remove caveman
```

### 24.2 Remove rule

Remove only files listed in `mansa.lock.json`.

If an untracked file matches the pack name, do not delete it without explicit prompt.

### 24.3 Remove flow

```txt
mansa remove hallmark
│
├─ read mansa.lock.json
├─ find managed hallmark files
├─ detect user modifications
├─ show removal plan
├─ confirm
├─ backup if needed
├─ remove managed files
├─ patch AGENTS.md managed block
└─ validate
```

### 24.4 Remove preview

```txt
Remove Hallmark?

DELETE  .agents/skills/hallmark/SKILL.md
DELETE  .agents/skills/hallmark/references/*
PATCH   AGENTS.md
PATCH   mansa.lock.json

○ Remove
○ Backup then remove
○ Cancel
```

### 24.5 Modified managed file

If file hash differs from lockfile:

```txt
Managed file changed since installation:
.agents/skills/hallmark/SKILL.md

Choose an action:

○ Keep file and untrack from Mansafara
○ Backup and remove
○ Show diff
○ Cancel
```

### 24.6 RTK remove

RTK is global-capable and can affect other projects.

Prompt:

```txt
RTK may be used by other projects.

Choose removal scope:

○ Remove Mansafara project references only
○ Run native uninstall command
○ Disable RTK for selected tool where supported
○ Cancel
```

Native uninstall command if Cargo-installed:

```bash
cargo uninstall rtk
```

Mansafara must not run it without explicit confirmation.

### 24.7 Caveman remove

Prompt:

```txt
Remove Caveman from:

◻ OpenCode project
◻ Codex project
◻ OpenCode global
◻ Codex global
```

If installed through upstream native command, prefer upstream uninstall if available. If no native uninstall is known, remove only Mansafara-tracked files and print manual cleanup guidance.

---

## 25. `mansa doctor`

### 25.1 Purpose

Validate the Mansafara setup and print proof.

`doctor` must not write files.

### 25.2 Checks

```txt
Project:
- project root
- mansa.config.json parse
- mansa.lock.json parse
- AGENTS.md managed block
- .agents/skills exists

OpenCode:
- opencode.json parse
- .opencode exists
- .opencode/package.json exists if plugins/tools require it
- shared skills visible in .agents/skills

Codex:
- .codex/config.toml parse
- .agents/skills exists
- shared skills valid

RTK:
- rtk --version
- rtk gain
- selected native init proof from lockfile

Caveman:
- selected target/scope detection
- native install proof
- project/global path proof
```

### 25.3 Doctor output

```txt
Mansafara Doctor

Project
✔ mansa.config.json valid
✔ mansa.lock.json valid
✔ AGENTS.md managed block found
✔ .agents/skills found

OpenCode
✔ opencode.json valid
✔ .opencode structure valid
✔ shared skills found

Codex
✔ .codex/config.toml valid
✔ shared skills found

RTK
✔ rtk --version
✔ rtk gain

Caveman
✔ OpenCode project setup detected
✔ Codex project setup detected

Result:
✔ Mansafara setup is valid
```

### 25.4 Doctor failure

```txt
Mansafara Doctor

Codex
✖ .codex/config.toml missing

Suggested fix:
mansa repair codex
```

---

## 26. `mansa status`

### 26.1 Purpose

Show current installed targets, packs, token reducers, and file ownership.

Example:

```txt
Mansafara Status

Targets:
- OpenCode
- Codex

Project packs:
- Superpowers: 8 shared skills
- Hallmark: installed

Token reducers:
- RTK: global codex enabled
- Caveman: project opencode enabled

Managed files:
- 18 files tracked in mansa.lock.json

Last updated:
2026-06-05 00:20:15
```

---

## 27. `mansa list`

### 27.1 Purpose

Show supported v1 targets, packs, and scopes.

Example:

```txt
Targets:
- opencode
- codex
- both

Project packs:
- superpowers
- hallmark

Token reducers:
- rtk
- caveman

Scopes:
- project
- global
- both
```

---

## 28. `mansa repair`

### 28.1 Purpose

Repair missing managed files without overwriting unmanaged files.

Syntax:

```bash
mansa repair
mansa repair opencode
mansa repair codex
mansa repair superpowers
mansa repair hallmark
```

### 28.2 Repair behavior

```txt
- Read mansa.lock.json
- Detect missing managed files
- Recreate only missing managed files
- Ask before changing modified files
- Validate after repair
```

---

## 29. `mansa explain`

### 29.1 Purpose

Explain what Mansafara controls and what it does not control.

Example:

```txt
Mansafara controls:
- mansa.config.json
- mansa.lock.json
- managed AGENTS.md block
- managed shared skills in .agents/skills
- managed OpenCode/Codex config patches

Mansafara does not control:
- user AGENTS.md content outside managed block
- unmanaged .opencode files
- unmanaged .codex files
- global RTK/Caveman installs not performed by Mansafara
```

---

## 30. File ownership model

### 30.1 `mansa.lock.json`

The lockfile must record every managed file:

```json
{
  "version": 1,
  "targets": ["opencode", "codex"],
  "packs": {
    "superpowers": {
      "source": "github:obra/superpowers",
      "files": [
        {
          "path": ".agents/skills/brainstorming/SKILL.md",
          "hash": "sha256:..."
        }
      ]
    }
  }
}
```

### 30.2 Ownership states

| State | Meaning | Allowed automatic action |
|---|---|---|
| missing | File does not exist | create |
| managed-clean | Exists and hash matches lock | update |
| managed-modified | Exists but hash differs | ask |
| unmanaged | Exists but not in lock | ask |
| generated-empty-dir | Empty dir created by Mansafara | remove when unused |

---

## 31. Error handling

### 31.1 External command failure

Print:

```txt
✖ Command failed

Command:
<command>

Reason:
<short reason>

Suggested actions:
○ Retry
○ Skip this step
○ Show full log
○ Cancel
```

### 31.2 User cancellation

If user cancels before execution:

```txt
Setup cancelled. No files changed.
```

If user cancels during execution:

```txt
Setup cancelled.

Completed:
✔ mansa.config.json created
✔ AGENTS.md patched

Not completed:
○ Hallmark install
○ Doctor validation

Run `mansa doctor` to inspect current state.
```

### 31.3 Partial failure

If some steps succeed and one fails:

```txt
Partial setup completed.

Succeeded:
✔ OpenCode files
✔ Superpowers skills

Failed:
✖ RTK install

Next:
mansa doctor
mansa add rtk
```

---

## 32. CLI transcripts

### 32.1 First-time setup

```txt
$ mansa init

Mansafara AI Kit
Setup OpenCode and Codex with shared project skills.

● Detecting project
✔ Project root: /repo/app
✔ Git repository detected

● Scanning environment
✔ node v22.11.0
✔ npm 10.9.0
✔ git 2.45.0
✔ opencode found
✔ codex found
▲ cargo not found
○ rtk not found

Select AI tools for this project
◉ OpenCode
◉ Codex

Select project packs
◉ Superpowers
◉ Hallmark

Select token reducers
◻ RTK
◼ Caveman

Where should Caveman be configured?
● Project only
○ Global only
○ Both

Planned changes

CREATE  mansa.config.json
CREATE  mansa.lock.json
CREATE  .agents/skills/brainstorming/SKILL.md
CREATE  .agents/skills/using-superpowers/SKILL.md
CREATE  .agents/skills/hallmark/SKILL.md
PATCH   AGENTS.md
PATCH   opencode.json
CREATE  .codex/config.toml

Apply these changes?
● Yes, apply
○ Show full diff
○ Cancel

● Writing files
✔ Project files written

● Installing Caveman
✔ Caveman installed for OpenCode
✔ Caveman installed for Codex

● Validating
✔ OpenCode valid
✔ Codex valid
✔ Shared skills valid

Done.

Next:
mansa doctor
```

### 32.2 Duplicate skill

```txt
Duplicate detected: .agents/skills/hallmark

Status:
- Exists on disk
- Not tracked by Mansafara
- Contains SKILL.md

Choose an action:
○ Skip this skill
○ Import as managed
○ Backup and replace
○ Show diff
○ Cancel setup
```

### 32.3 Existing setup

```txt
$ mansa init

Existing Mansafara setup found.

Targets:
✔ OpenCode
✔ Codex

Packs:
✔ Superpowers
✔ Hallmark

What do you want to do?
○ Continue and update setup
○ Add missing tools or packs
○ Validate only
○ Skip token reducers and continue
○ Cancel
```

### 32.4 Dry run

```txt
$ mansa init --dry-run

DRY RUN MODE

No files will be changed.
No install commands will be executed.

Planned changes:
PATCH   AGENTS.md
CREATE  .agents/skills/hallmark/SKILL.md
PATCH   mansa.lock.json
```

---

## 33. Implementation requirements

### 33.1 Must use a command registry

Commands must not be scattered across random files.

Required structure:

```txt
src/
├─ cli.ts
├─ commands/
│  ├─ init.ts
│  ├─ add.ts
│  ├─ remove.ts
│  ├─ doctor.ts
│  ├─ status.ts
│  ├─ list.ts
│  ├─ repair.ts
│  └─ explain.ts
├─ ui/
│  ├─ prompts.ts
│  ├─ spinner.ts
│  ├─ diff.ts
│  ├─ table.ts
│  └─ transcript.ts
├─ core/
│  ├─ detect.ts
│  ├─ validate.ts
│  ├─ plan.ts
│  ├─ execute.ts
│  ├─ ownership.ts
│  ├─ lockfile.ts
│  └─ backup.ts
└─ integrations/
   ├─ opencode.ts
   ├─ codex.ts
   ├─ rtk.ts
   ├─ caveman.ts
   ├─ superpowers.ts
   └─ hallmark.ts
```

### 33.2 Required internal pipeline

Every write command must follow this pipeline:

```txt
parse args
↓
detect project
↓
scan environment
↓
load existing config/lock
↓
build desired state
↓
detect conflicts
↓
resolve conflicts through prompts or safe defaults
↓
build change plan
↓
preview change plan
↓
execute
↓
validate
↓
print summary
```

No command may directly write files before this pipeline reaches execution.

---

## 34. Testing requirements

### 34.1 Tests to keep

Keep tests for:

```txt
- command parsing
- dry-run
- duplicate resolution
- managed block update
- lockfile ownership
- OpenCode config patch
- Codex config patch
- shared skills install path
- remove behavior
- doctor validation
```

### 34.2 Tests to delete

Delete old test fixtures related to:

```txt
- audit
- brainstorm agents
- auto-generated skills
- old ai-stack names
- old global non-RTK/Caveman behavior
- old composer architecture
```

### 34.3 Golden CLI transcript tests

Add transcript tests for:

```txt
mansa init first-time setup
mansa init existing setup
mansa init duplicate skill
mansa init --dry-run
mansa add hallmark
mansa remove hallmark
mansa doctor success
mansa doctor failure
```

---

## 35. Acceptance criteria

### 35.1 General CLI acceptance

- `mansa init` is interactive by default.
- User can select OpenCode, Codex, or both.
- User can select Superpowers, Hallmark, both, or none.
- User can select RTK, Caveman, both, or skip.
- User can select project/global/both only for RTK and Caveman.
- Every duplicate produces a prompt.
- Every unmanaged conflict produces a prompt.
- Every planned file change is shown before execution.
- `--dry-run` writes nothing.
- `--yes` never overwrites unmanaged files.
- `--force` creates backups before replacement.
- Final output shows validation proof.
- `mansa doctor` can validate the result independently.

### 35.2 OpenCode acceptance

- `opencode.json` is created or safely patched.
- `.opencode/` structure is created only if missing.
- Superpowers/Hallmark shared skills are not installed into `.opencode/skills` by default.
- `.agents/skills` is used for shared skills.
- `mansa doctor` validates OpenCode config.

### 35.3 Codex acceptance

- `.codex/config.toml` is created or safely patched.
- Superpowers/Hallmark shared skills are not installed into `.codex/skills` by default.
- `.agents/skills` is used for shared skills.
- `mansa doctor` validates Codex config.

### 35.4 RTK acceptance

- RTK install requires successful `rtk gain`.
- If Cargo is missing, RTK install stops with a clear message.
- If wrong RTK exists, user gets choices.
- RTK is not installed as a `.agents/skills` folder.
- RTK selected scope is recorded in `mansa.lock.json`.
- `mansa doctor` validates RTK using `rtk --version` and `rtk gain`.

### 35.5 Caveman acceptance

- Caveman can be selected independently from RTK.
- Caveman can target OpenCode, Codex, or both.
- Caveman can be project/global/both where supported.
- Existing global/project Caveman never gets silently disabled.
- Duplicate Caveman setup always gives a choice.
- Caveman install proof is printed.
- `mansa doctor` validates selected Caveman target/scope.

### 35.6 File ownership acceptance

- All created/modified files are recorded in `mansa.lock.json`.
- User content outside managed blocks is preserved.
- Modified managed files trigger a prompt before update/remove.
- Unmanaged files trigger a prompt before update/remove.
- Backups are created before destructive replacement.

---

## 36. Reference commands and docs

RTK:

```bash
cargo install --git https://github.com/rtk-ai/rtk
rtk --version
rtk gain
rtk init -g --codex
```

Caveman:

```bash
npx -y github:JuliusBrussee/caveman -- --only opencode
npx skills add JuliusBrussee/caveman -a codex
```

OpenCode skills:

```txt
.agents/skills/<name>/SKILL.md
```

Codex skills:

```txt
.agents/skills/<name>/SKILL.md
```

---

## 37. Final rule

The CLI must always make the next action visible.

For every setup step, the user must be able to answer:

```txt
What did Mansafara detect?
What will Mansafara change?
What will Mansafara skip?
What command will Mansafara run?
What proof shows the setup works?
How do I undo it?
```

If the CLI cannot answer those questions clearly, the implementation is incomplete.
