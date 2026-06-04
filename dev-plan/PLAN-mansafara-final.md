# Mansafara AI Kit — Final Implementation Plan

## 1. Product Identity

Repository:

```txt
mansafara-ai-kit
```

NPM package:

```txt
@mansafara/ai-kit
```

CLI binary:

```txt
mansafara
```

Global state directory:

```txt
~/.mansafara/ai-kit/
```

Main command examples:

```bash
pnpm dlx @mansafara/ai-kit init
npx @mansafara/ai-kit init

mansafara init
mansafara audit --apply
mansafara add rtk
mansafara add caveman
mansafara target add codex
mansafara target add opencode
```

---

## 2. Product Goal

Mansafara AI Kit is a CLI package manager / installer for AI coding-agent setup.

Its purpose is to prevent users from manually installing and configuring:

```txt
- RTK
- Caveman
- Hallmark
- Taste Skill
- Superpowers
- ECC
- CodeGraph
- Understand Anything
- custom project skills
- OpenCode agents
- OpenCode commands
- OpenCode plugins
- Codex agents
- Codex rules
- Codex hooks
- Codex skills
```

The CLI should make setup repeatable, auditable, removable, and syncable.

---

## 3. Core Concept

The product is not a new AI agent.

It is an orchestrator:

```txt
install / detect / audit / compose / generate / sync / remove
```

High-level flow:

```txt
User runs command
→ Mansafara detects global/project context
→ Mansafara detects selected target: OpenCode, Codex, or both
→ Mansafara audits project or asks profile questions for new project
→ Mansafara resolves installed packs and capabilities
→ Mansafara composes hybrid skills/agents/rules/commands
→ Mansafara generates files using target adapters
→ Mansafara writes lockfile
→ Mansafara verifies setup through doctor
```

---

## 4. Core Principle

### 4.1 Native-first, adapter-second, fallback-last

For upstream tools such as RTK and Caveman, Mansafara must not reimplement their logic.

Correct strategy:

```txt
1. Native-first
   Use upstream/native installer, integration, or source whenever possible.

2. Adapter-second
   Generate target-specific wrapper/config if the target needs it.

3. Fallback-last
   If native support cannot be verified, use shared skill/instruction fallback.
```

Examples:

```txt
RTK:
- detect/install RTK binary
- run native RTK init where supported
- OpenCode: native RTK plugin/integration if available
- Codex: native/global init when available + instruction fallback
- do not recreate RTK rewrite engine

Caveman:
- install upstream/source skill
- provide passive/default-on/project-on mode
- do not rewrite Caveman manually
```

### 4.2 Audit-first for project setup

For existing projects:

```txt
audit existing files
→ detect stack
→ generate appropriate setup
```

For new/empty projects:

```txt
ask project profile
→ generate setup from selected profile
→ allow future audit after real app scaffold exists
```

### 4.3 Smallest correct enforcement layer

Do not generate hooks/plugins unless needed.

Decision rule:

```txt
Workflow/instruction
→ skill or AGENTS.md

Command permission
→ Codex rules / OpenCode config

Deterministic lifecycle automation
→ Codex hook / OpenCode plugin if needed

Runtime interception/pattern enforcement
→ OpenCode plugin or Codex hook/rules combination

Installable multi-project bundle
→ Codex plugin
```

---

## 5. Tech Stack

Use a pure Node.js TypeScript CLI.

```txt
Runtime       : Node.js 20+
Language      : TypeScript
Package mgr   : pnpm
CLI parser    : commander
Prompt UI     : @clack/prompts
Color output  : picocolors
Validation    : zod
Shell runner  : execa
FS helpers    : fs-extra
Glob scanner  : fast-glob
Build         : tsdown
Test          : vitest
Docs          : VitePress
```

Do not use for v1:

```txt
DB
MSW
React Query
Zustand
React
Svelte
Vite app
Prisma
SQLite
```

Reason:

```txt
This is a CLI package.
State is small and file-based.
```

State files:

```txt
~/.mansafara/ai-kit/config.json
~/.mansafara/ai-kit/lock.json

project/ai-stack.config.json
project/ai-stack.lock.json
```

---

## 6. Dependencies

Install:

```bash
pnpm add commander @clack/prompts picocolors zod execa fs-extra fast-glob
pnpm add -D typescript tsx tsdown vitest vitepress @types/node @types/fs-extra
```

---

## 7. Package JSON

```json
{
  "name": "@mansafara/ai-kit",
  "version": "0.1.0",
  "type": "module",
  "description": "AI stack package manager for OpenCode, Codex, RTK, Caveman, and reusable agent skills.",
  "bin": {
    "mansafara": "./dist/cli.js"
  },
  "files": [
    "dist",
    "README.md"
  ],
  "scripts": {
    "dev": "tsx src/cli.ts",
    "build": "tsdown",
    "test": "vitest",
    "test:run": "vitest run",
    "typecheck": "tsc --noEmit",
    "docs:dev": "vitepress dev docs",
    "docs:build": "vitepress build docs",
    "docs:preview": "vitepress preview docs"
  },
  "dependencies": {
    "@clack/prompts": "latest",
    "commander": "latest",
    "execa": "latest",
    "fast-glob": "latest",
    "fs-extra": "latest",
    "picocolors": "latest",
    "zod": "latest"
  },
  "devDependencies": {
    "@types/fs-extra": "latest",
    "@types/node": "latest",
    "tsdown": "latest",
    "tsx": "latest",
    "typescript": "latest",
    "vitepress": "latest",
    "vitest": "latest"
  },
  "engines": {
    "node": ">=20"
  }
}
```

---

## 8. Repository Structure

```txt
mansafara-ai-kit/
├─ package.json
├─ pnpm-lock.yaml
├─ tsconfig.json
├─ tsdown.config.ts
├─ vitest.config.ts
├─ README.md
│
├─ src/
│  ├─ cli.ts
│  │
│  ├─ commands/
│  │  ├─ init.ts
│  │  ├─ add.ts
│  │  ├─ remove.ts
│  │  ├─ target.ts
│  │  ├─ switch.ts
│  │  ├─ sync.ts
│  │  ├─ doctor.ts
│  │  ├─ audit.ts
│  │  ├─ rtk.ts
│  │  ├─ caveman.ts
│  │  └─ docs.ts
│  │
│  ├─ core/
│  │  ├─ context.ts
│  │  ├─ registry.ts
│  │  ├─ planner.ts
│  │  ├─ resolver.ts
│  │  ├─ normalizer.ts
│  │  ├─ writer.ts
│  │  ├─ lockfile.ts
│  │  ├─ managed-block.ts
│  │  ├─ schema.ts
│  │  └─ security.ts
│  │
│  ├─ compose/
│  │  ├─ capability-graph.ts
│  │  ├─ hybrid-composer.ts
│  │  ├─ conflict-resolver.ts
│  │  ├─ routing-rules.ts
│  │  ├─ generated-skill.ts
│  │  └─ policy-compiler.ts
│  │
│  ├─ adapters/
│  │  ├─ shared.ts
│  │  ├─ opencode.ts
│  │  └─ codex.ts
│  │
│  ├─ packs/
│  │  ├─ index.ts
│  │  ├─ caveman.ts
│  │  ├─ rtk.ts
│  │  ├─ hallmark.ts
│  │  ├─ taste-skill.ts
│  │  ├─ superpowers.ts
│  │  ├─ ecc.ts
│  │  ├─ codegraph.ts
│  │  └─ understand-anything.ts
│  │
│  ├─ audit/
│  │  ├─ detect-project.ts
│  │  ├─ detect-package-manager.ts
│  │  ├─ detect-framework.ts
│  │  ├─ detect-db.ts
│  │  ├─ detect-ui.ts
│  │  ├─ detect-seo.ts
│  │  ├─ detect-docs.ts
│  │  └─ recommend.ts
│  │
│  ├─ templates/
│  │  ├─ shared/
│  │  │  ├─ AGENTS.md
│  │  │  └─ skills/
│  │  ├─ opencode/
│  │  │  ├─ agents/
│  │  │  ├─ commands/
│  │  │  └─ opencode.jsonc
│  │  └─ codex/
│  │     ├─ agents/
│  │     ├─ config.toml
│  │     └─ rules/
│  │
│  └─ utils/
│     ├─ exec.ts
│     ├─ fs.ts
│     ├─ logger.ts
│     └─ paths.ts
│
├─ tests/
│  ├─ planner.test.ts
│  ├─ writer.test.ts
│  ├─ audit.test.ts
│  ├─ lockfile.test.ts
│  ├─ composer.test.ts
│  └─ fixtures/
│     ├─ vite-react/
│     ├─ next-prisma/
│     ├─ node-api/
│     ├─ react-helmet-marketing/
│     ├─ shadcn-radix/
│     └─ generic-empty/
│
└─ docs/
   ├─ index.md
   ├─ guide/
   │  ├─ getting-started.md
   │  ├─ global-setup.md
   │  ├─ project-setup.md
   │  ├─ new-project.md
   │  ├─ existing-project.md
   │  ├─ opencode.md
   │  ├─ codex.md
   │  ├─ packs.md
   │  ├─ commands.md
   │  └─ troubleshooting.md
   └─ .vitepress/
      └─ config.ts
```

---

## 9. Main Architecture

```txt
User command
  ↓
commands/*
  ↓
core/context.ts
  ↓
audit/* or profile wizard
  ↓
core/registry.ts
  ↓
compose/capability-graph.ts
  ↓
compose/hybrid-composer.ts
  ↓
compose/policy-compiler.ts
  ↓
core/planner.ts
  ↓
adapters/shared.ts
adapters/opencode.ts
adapters/codex.ts
  ↓
core/writer.ts
  ↓
config + lockfile
  ↓
doctor verification
```

---

## 10. Scope Model

### Global scope

Global is for personal defaults across all projects.

Default global packs:

```txt
caveman
rtk
safe-git
secret-safety
package-manager-pnpm
global-agent-style
```

Global output:

```txt
~/.mansafara/ai-kit/
├─ config.json
├─ lock.json
└─ cache/

~/.agents/
└─ skills/
   ├─ caveman/
   │  └─ SKILL.md
   └─ rtk-token-optimizer/
      └─ SKILL.md

~/.codex/
└─ AGENTS.md

~/.config/opencode/
└─ AGENTS.md
```

### Project scope

Project is for repository-specific setup.

Project output:

```txt
project/
├─ AGENTS.md
├─ ai-stack.config.json
├─ ai-stack.lock.json
├─ .agents/
│  └─ skills/
├─ opencode.jsonc
├─ .opencode/
└─ .codex/
```

---

## 11. Target Model

### Shared target

```txt
AGENTS.md
.agents/skills/
```

### OpenCode target

```txt
opencode.jsonc
.opencode/
├─ agents/
├─ commands/
├─ plugins/ optional
└─ skills/ optional opencode-only
```

### Codex target

```txt
.codex/
├─ config.toml
├─ agents/
├─ rules/
├─ hooks.json optional
└─ hooks/ optional

.agents/plugins/ optional
plugins/ optional
```

---

## 12. Default Output for `init --target both`

```txt
project/
├─ AGENTS.md
├─ ai-stack.config.json
├─ ai-stack.lock.json
├─ .agents/
│  └─ skills/
│     ├─ code-review/
│     │  └─ SKILL.md
│     ├─ api-contract/
│     │  └─ SKILL.md
│     ├─ db-migration/
│     │  └─ SKILL.md
│     ├─ frontend-ui/
│     │  └─ SKILL.md
│     └─ update-docs/
│        └─ SKILL.md
├─ opencode.jsonc
├─ .opencode/
│  ├─ agents/
│  │  ├─ brainstorm.md
│  │  ├─ engineer.md
│  │  ├─ designer.md
│  │  └─ research-auditor.md
│  └─ commands/
│     ├─ audit.md
│     ├─ plan.md
│     ├─ build.md
│     ├─ design.md
│     ├─ review.md
│     └─ update-docs.md
└─ .codex/
   ├─ config.toml
   ├─ agents/
   │  ├─ brainstorm.toml
   │  ├─ engineer.toml
   │  ├─ designer.toml
   │  └─ research-auditor.toml
   └─ rules/
      └─ default.rules
```

---

## 13. Config and Lock Files

### `ai-stack.config.json`

```json
{
  "version": 1,
  "targets": ["opencode", "codex"],
  "activeTarget": "both",
  "scope": "project",
  "projectMode": "existing",
  "profile": null,
  "packs": {
    "hallmark": {
      "enabled": true,
      "scope": "project",
      "mode": "skill"
    },
    "taste-skill": {
      "enabled": true,
      "scope": "project",
      "mode": "skill"
    },
    "superpowers": {
      "enabled": false,
      "scope": "project",
      "mode": "selected"
    }
  },
  "docs": {
    "targets": [
      "AGENTS.md",
      "README.md",
      "PROJECT_STRUCTURE.md",
      "DESIGN.md",
      "CONTRIBUTING.md",
      "docs/**/*.md"
    ],
    "mode": "update-when-needed"
  },
  "adapters": {
    "opencode": {
      "agents": true,
      "commands": true,
      "plugins": false
    },
    "codex": {
      "agents": true,
      "rules": true,
      "hooks": false,
      "plugins": false
    }
  }
}
```

### `ai-stack.lock.json`

```json
{
  "version": 1,
  "managedFiles": [
    {
      "path": ".agents/skills/hallmark/SKILL.md",
      "pack": "hallmark",
      "scope": "project",
      "checksum": "sha256-..."
    },
    {
      "path": ".opencode/commands/update-docs.md",
      "pack": "base-commands",
      "scope": "project",
      "checksum": "sha256-..."
    },
    {
      "path": ".codex/agents/designer.toml",
      "pack": "base-agents",
      "scope": "project",
      "checksum": "sha256-..."
    }
  ],
  "sources": {
    "hallmark": {
      "source": "github:nutlope/hallmark",
      "version": "pinned-sha"
    }
  }
}
```

---

## 14. Pack Registry

```ts
export type PackDefinition = {
  name: string;
  defaultScope: "global" | "project";
  type:
    | "skill"
    | "skill-pack"
    | "native-source-skill"
    | "native-integration"
    | "audit-tool"
    | "mcp-tool";
  targets: Array<"shared" | "opencode" | "codex">;
  risk: "safe" | "executable" | "network" | "auth";
  capabilities: string[];
  activatesOn?: string[];
  enhances?: string[];
  conflictsWith?: string[];
};
```

Initial packs:

```txt
caveman
rtk
hallmark
taste-skill
superpowers
ecc
codegraph
understand-anything
```

---

## 15. Hybrid Composer

Hybrid Composer combines project audit results and installed packs.

```txt
project audit result
+ installed packs
+ pack capabilities
+ target tool adapter
= generated AI setup
```

It must avoid merging all skills into one giant prompt. It generates targeted skills, agents, routing rules, commands, and optional plugins/hooks.

Example:

```txt
React + Vite + Tailwind + shadcn + Radix + React Helmet
+ Hallmark + Taste Skill + Superpowers

Generated:
- seo-metadata skill
- frontend-ui skill
- shadcn-radix-ui skill
- marketing-page-review skill
- Designer agent
- Engineer agent
- Brainstorm agent
- /design command for OpenCode
- /review command for OpenCode
- update-docs workflow
```

Skipped:

```txt
- db-migration if no database is detected
- api-contract if no API routes are detected
- hooks/plugins if skill + agent routing is enough
```

---

## 16. Policy Compiler

Decision table:

| Need | Default Output | Strict Output |
|---|---|---|
| TypeScript code quality | Skill | Hook/plugin if enforcement is required |
| SEO React Helmet workflow | Skill | Usually no hook |
| shadcn/Radix pattern | Skill + Designer agent | Plugin/hook if blocking changes is needed |
| No npm in pnpm project | AGENTS + Codex rules | OpenCode plugin if runtime interception is required |
| Always update docs | OpenCode command + Codex skill | Codex hook / OpenCode plugin |
| Run typecheck after TS edits | Command + instruction | Codex hook / OpenCode plugin |
| Dangerous shell command | Codex rules / OpenCode permission | Runtime plugin if complex inspection is needed |
| RTK command rewrite | Native RTK integration | Native RTK plugin/hook, not our reimplementation |
| Caveman response style | Global skill | Default-on global/project if selected |

Codex:

```txt
Skills  → reusable workflows
Rules   → command allow/deny/ask
Hooks   → lifecycle automation
Plugins → distribution bundle only when needed
```

OpenCode:

```txt
Commands → slash workflows
Agents   → specialist roles
Plugins  → runtime interception / guardrails
Skills   → reusable shared workflows
```

---

## 17. Built-in Agents

Mansafara must generate these baseline agents for both OpenCode and Codex:

```txt
brainstorm
engineer
designer
research-auditor
```

### Brainstorm

```txt
- explore options before implementation
- read ai-stack.config.json and installed packs
- use Superpowers/ECC methodology if installed
- delegate UI tasks to Designer
- delegate implementation to Engineer
- do not edit files unless explicitly asked
```

### Engineer

```txt
- implement features
- use installed project skills
- follow AGENTS.md
- run checks
- respect API/database contracts
```

### Designer

```txt
- handle UI/UX/frontend visual quality
- use Hallmark/Taste when installed
- use shadcn-radix-ui skill when detected
- use seo-metadata skill when UI changes affect metadata/SEO
- avoid generic AI-looking UI
```

### Research Auditor

```txt
- inspect project at setup/audit time
- detect stack and architecture
- detect existing AI setup
- recommend skills/agents/hooks/plugins/rules
- do not generate risky hooks/plugins without approval
```

---

## 18. OpenCode Commands and Codex Skills

| Workflow | OpenCode | Codex |
|---|---|---|
| audit | `.opencode/commands/audit.md` → `/audit` | `.agents/skills/audit-project/SKILL.md` |
| plan | `.opencode/commands/plan.md` → `/plan` | `.agents/skills/plan/SKILL.md` |
| build | `.opencode/commands/build.md` → `/build` | `.agents/skills/build/SKILL.md` |
| design | `.opencode/commands/design.md` → `/design` | `.agents/skills/design/SKILL.md` |
| review | `.opencode/commands/review.md` → `/review` | `.agents/skills/review/SKILL.md` |
| update docs | `.opencode/commands/update-docs.md` → `/update-docs` | `.agents/skills/update-docs/SKILL.md` |

---

## 19. Built-in Documentation Sync Workflow

OpenCode output:

```txt
.opencode/commands/update-docs.md
```

Codex output:

```txt
.agents/skills/update-docs/SKILL.md
```

CLI helpers:

```bash
mansafara docs update
mansafara docs check
```

Docs discovery must not depend only on Markdown files explicitly provided by the user.

Default candidates:

```txt
AGENTS.md
README.md
CONTRIBUTING.md
CHANGELOG.md
docs/**/*.md
docs/**/*.mdx
*.md
*.mdx
STRUCTURE.md
PROJECT_STRUCTURE.md
ARCHITECTURE.md
DESIGN.md
API.md
PACKAGE_STRUCTURE.md
```

Additional auto-discovery patterns:

```txt
docs/**/*
handbook/**/*
guides/**/*
architecture/**/*
design/**/*
```

The workflow must inspect:

```txt
git diff
git status
package.json
src/ tree
app/ tree
components/ tree
routes/API folders
prisma/drizzle/schema files
config files
AI setup files:
- AGENTS.md
- .agents/skills
- .opencode
- .codex
- ai-stack.config.json
- ai-stack.lock.json
```

It should update only docs that are stale or incomplete.

---

## 20. RTK Behavior

RTK is global by default and native-first.

Do:

```txt
- detect rtk binary
- install RTK through official method if user approves
- run native RTK init where supported
- generate instruction fallback
- verify through doctor
```

Do not:

```txt
- reimplement RTK rewrite logic
- create custom RTK hooks by default
- claim auto-rewrite until verified
```

Commands:

```bash
mansafara add rtk --scope global --target both
mansafara rtk status
mansafara rtk enable --target opencode --global
mansafara rtk enable --target codex --global
mansafara rtk disable --target opencode --global
```

---

## 21. Caveman Behavior

Caveman is global by default and native/source-first.

Modes:

```txt
passive     → install skill only
project-on  → patch project AGENTS.md
default-on  → patch global AGENTS files
```

Default:

```txt
global passive
```

Commands:

```bash
mansafara add caveman --scope global
mansafara caveman status
mansafara caveman enable --scope global
mansafara caveman disable --scope global
```

---

## 22. Audit Engine

Audit is the brain of project setup.

```txt
mansafara audit
↓
scan project
↓
detect stack + config + dependency + folder pattern
↓
detect existing AI setup
↓
detect installed packs
↓
generate recommendation
↓
preview plan
↓
apply if user approves
```

Files to inspect:

```txt
package.json
pnpm-lock.yaml
package-lock.json
yarn.lock
bun.lockb
tsconfig.json
jsconfig.json
eslint.config.*
.prettierrc*
biome.json
next.config.*
vite.config.*
tailwind.config.*
components.json
prisma/schema.prisma
drizzle.config.*
src/
app/
pages/
components/
routes/
tests/
.github/workflows/
```

Detection examples:

```txt
pnpm-lock.yaml       → packageManager = pnpm
tsconfig.json        → TypeScript project
vite.config.ts       → framework = Vite
next.config.ts       → framework = Next.js
dependencies.react   → React
components.json      → shadcn/ui
@radix-ui/react-*    → Radix UI
react-helmet         → SEO via React Helmet
react-helmet-async   → SEO via React Helmet Async
prisma/schema.prisma → Prisma
src/app/api/**       → API routes
```

Recommendation examples:

```txt
TypeScript:
- typescript-quality skill
- typecheck command
- Engineer agent routing

pnpm:
- package-manager-pnpm rule
- Codex rules for install commands
- OpenCode permission/config
- plugin only in strict mode

shadcn/Radix:
- shadcn-radix-ui skill
- Designer agent routing

React Helmet:
- seo-metadata skill

Prisma:
- db-migration skill

API routes:
- api-contract skill

No DB:
- skip db-migration

No API:
- skip api-contract
```

---

## 23. New Project Mode

When a project is empty, use profile-based setup.

Command:

```bash
mansafara init --new
```

Wizard:

```txt
? Project type
  ○ Fullstack web app
  ○ Company profile / marketing site
  ○ SaaS dashboard
  ○ Backend API
  ○ Mobile app
  ○ Package/library
  ○ Generic

? Frontend
  ○ Next.js
  ○ Vite React
  ○ React Router
  ○ None

? Styling
  ○ Tailwind
  ○ shadcn/ui + Radix
  ○ CSS Modules
  ○ None

? Backend
  ○ Next API routes
  ○ Express/Fastify
  ○ NestJS
  ○ None

? Database
  ○ Prisma
  ○ Drizzle
  ○ None

? SEO
  ○ Next Metadata API
  ○ React Helmet
  ○ react-helmet-async
  ○ None
```

Example:

```bash
mkdir compro-mansafara
cd compro-mansafara
mansafara init --new
```

If user scaffolds the real app after Mansafara init:

```bash
mansafara init --new --profile company-profile
pnpm create vite .
mansafara audit --apply
mansafara sync
```

---

## 24. Init Wizard

Command:

```bash
mansafara init
```

Wizard defaults:

```txt
scope       = both
target      = both
project     = audit-based unless empty
RTK         = full global
Caveman     = global passive
risky stuff = ask before enable
```

Wizard questions:

```txt
? Setup scope
  ● Global + current project
  ○ Global only
  ○ Project only

? Target AI tools
  ● Both OpenCode + Codex
  ○ OpenCode only
  ○ Codex only

? Is this a new project?
  ○ Yes, generate from profile
  ● No, audit existing project

? Global token-saving setup
  ● Recommended: Caveman + RTK full global
  ○ Minimal: install skills only, no auto rewrite
  ○ Custom

? Optional packs
  ◉ Superpowers selected
  ◉ Hallmark if UI project
  ◉ Taste Skill if UI project
  ○ ECC selected
  ○ Understand Anything audit helper
  ○ CodeGraph later/experimental

? Risky executable integrations
  ● Ask before enabling hooks/plugins
  ○ Generate disabled
  ○ Enable automatically
```

---

## 25. CLI Commands

```bash
mansafara init
mansafara init --scope global
mansafara init --scope project
mansafara init --scope both
mansafara init --target opencode
mansafara init --target codex
mansafara init --target both
mansafara init --new
mansafara init --profile company-profile
mansafara init --preset minimal
mansafara init --preset recommended
mansafara init --preset full
mansafara init --dry-run
mansafara init --yes
```

```bash
mansafara add <pack...>
mansafara add rtk
mansafara add caveman
mansafara add hallmark
mansafara add taste-skill
mansafara add superpowers --mode selected
mansafara add ecc --mode selected
mansafara add codegraph --as mcp
mansafara add understand-anything --as audit

mansafara remove <pack...>
```

```bash
mansafara target add opencode
mansafara target add codex
mansafara target add both
mansafara target remove opencode
mansafara target remove codex

mansafara switch opencode
mansafara switch codex
mansafara switch both
```

```bash
mansafara audit
mansafara audit --apply
mansafara audit --json

mansafara sync
mansafara sync --target opencode
mansafara sync --target codex
mansafara sync --dry-run

mansafara doctor
mansafara list
mansafara status
```

```bash
mansafara rtk status
mansafara rtk enable --target opencode --global
mansafara rtk enable --target codex --global
mansafara rtk disable --target opencode --global

mansafara caveman status
mansafara caveman enable --scope global
mansafara caveman disable --scope global

mansafara docs update
mansafara docs check
```

---

## 26. Test Fixtures

Fixtures are fake projects used for tests. They do not require real dependency installation.

```txt
tests/fixtures/
├─ vite-react/
├─ next-prisma/
├─ node-api/
├─ react-helmet-marketing/
├─ shadcn-radix/
└─ generic-empty/
```

Expected fixture coverage:

```txt
vite-react:
- Vite + React + TypeScript + pnpm
- recommend frontend-ui + Designer

next-prisma:
- Next.js + Prisma + API routes
- recommend frontend-ui + api-contract + db-migration

node-api:
- backend only
- recommend Engineer + api-contract
- no Designer by default

react-helmet-marketing:
- React Helmet + marketing/company-profile
- recommend seo-metadata + Designer

shadcn-radix:
- components.json + @radix-ui/react-*
- recommend shadcn-radix-ui + Designer

generic-empty:
- no crash
- fallback AGENTS.md
- generic code-review
- new project mode if requested
```

---

## 27. Vitest Test Plan

```txt
planner.test.ts
- target both generates shared + OpenCode + Codex actions
- update-docs creates OpenCode command and Codex skill

writer.test.ts
- write file to temp dir
- patch managed block idempotently
- dry-run does not write files

audit.test.ts
- fixtures detect correct stack and recommendations

composer.test.ts
- Hallmark + Taste + React routes to Designer
- Superpowers routes Brainstorm and Engineer
- SEO + React Helmet generates seo-metadata
- no DB means db-migration is skipped

lockfile.test.ts
- add pack writes managedFiles
- remove pack removes only managed files

rtk.test.ts
- missing RTK warns
- OpenCode RTK plan includes native init action
- Codex RTK plan includes instruction fallback
```

---

## 28. Writer and Managed Blocks

Markdown:

```md
<!-- mansafara:start rtk-global -->
...
<!-- mansafara:end rtk-global -->
```

TOML:

```toml
# mansafara:start base-codex
...
# mansafara:end base-codex
```

JSONC:

```jsonc
// mansafara managed file
{
  "$schema": "https://opencode.ai/config.json"
}
```

Removal rule:

```txt
Remove only:
- files tracked in lockfile
- managed blocks with known block IDs

Never remove:
- user-owned files
- unknown config blocks
- external files not listed in lockfile
- secrets
```

---

## 29. Security Policy

Safe by default:

```txt
Auto-generate:
- SKILL.md
- AGENTS.md managed block
- OpenCode agents
- OpenCode commands
- Codex agents
- Codex rules conservative

Require confirmation:
- native installer commands
- RTK init
- OpenCode plugins
- Codex hooks
- Codex plugins
- MCP config
- binary installers
- network downloads
```

No postinstall scripts.

All setup must be explicit:

```bash
mansafara init
mansafara add <pack>
```

Secret scan warnings:

```txt
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GITHUB_TOKEN=
sk-
ghp_
.env content
```

---

## 30. VitePress Docs

```txt
docs/
├─ index.md
├─ guide/
│  ├─ getting-started.md
│  ├─ global-setup.md
│  ├─ project-setup.md
│  ├─ new-project.md
│  ├─ existing-project.md
│  ├─ opencode.md
│  ├─ codex.md
│  ├─ packs.md
│  ├─ commands.md
│  └─ troubleshooting.md
└─ .vitepress/
   └─ config.ts
```

---

## 31. Implementation Phases

### Phase 1 — CLI skeleton

```txt
package.json
tsconfig.json
tsdown.config.ts
src/cli.ts
commands/doctor.ts
commands/init.ts
logger
```

Acceptance:

```bash
pnpm dev doctor
pnpm dev init --dry-run
pnpm build
node dist/cli.js doctor
```

### Phase 2 — Writer and managed blocks

```txt
writer.ts
managed-block.ts
lockfile.ts
dry-run preview
safe write
```

### Phase 3 — Shared and target adapters

```txt
adapters/shared.ts
adapters/opencode.ts
adapters/codex.ts
templates/shared
templates/opencode
templates/codex
```

Expected dry-run includes:

```txt
AGENTS.md
.agents/skills/code-review/SKILL.md
.agents/skills/update-docs/SKILL.md
opencode.jsonc
.opencode/agents/brainstorm.md
.opencode/commands/update-docs.md
.codex/config.toml
.codex/agents/brainstorm.toml
```

### Phase 4 — RTK and Caveman

```txt
packs/rtk.ts
packs/caveman.ts
commands/rtk.ts
commands/caveman.ts
```

### Phase 5 — Add/remove packs

```txt
commands/add.ts
commands/remove.ts
pack registry
lockfile removal
```

### Phase 6 — Target add/remove/switch

```txt
commands/target.ts
commands/switch.ts
```

### Phase 7 — Audit engine

```txt
audit/detect-project.ts
audit/recommend.ts
tests/fixtures/*
```

### Phase 8 — Hybrid Composer and Policy Compiler

```txt
compose/capability-graph.ts
compose/hybrid-composer.ts
compose/conflict-resolver.ts
compose/policy-compiler.ts
```

### Phase 9 — New Project Mode

```txt
init --new
profile wizard
profile presets
```

### Phase 10 — Docs

```txt
VitePress docs
getting started
commands reference
packs reference
OpenCode guide
Codex guide
new project guide
existing project guide
```

---

## 32. Definition of Done for v0.1

v0.1 must support:

```txt
mansafara doctor
mansafara init --dry-run
mansafara init --scope project --target both
mansafara init --new
mansafara add caveman --scope global
mansafara add rtk --scope global
mansafara add hallmark --scope project
mansafara remove hallmark
mansafara audit
mansafara docs update
```

v0.1 must generate:

```txt
AGENTS.md
ai-stack.config.json
ai-stack.lock.json
.agents/skills/*
opencode.jsonc
.opencode/agents/*
.opencode/commands/*
.codex/config.toml
.codex/agents/*
.codex/rules/default.rules
```

v0.1 must not:

```txt
- require database
- require web app
- run postinstall scripts
- auto-enable risky hooks/plugins without confirmation
- delete user-owned files
- reimplement RTK logic
- reimplement Caveman logic
```

---

## 33. Example User Flows

### First-time machine setup

```bash
pnpm dlx @mansafara/ai-kit init
```

Selected:

```txt
scope = global + project
target = both
RTK = full global where supported
Caveman = global passive
project = audit-based
```

### Existing OpenCode project, add Codex

```bash
mansafara target add codex
```

Result:

```txt
.codex/config.toml
.codex/agents/*
.codex/rules/default.rules
ai-stack.config.json updated
```

### Existing Codex project, add OpenCode

```bash
mansafara target add opencode
```

Result:

```txt
opencode.jsonc
.opencode/agents/*
.opencode/commands/*
ai-stack.config.json updated
```

### Add UI design skills

```bash
mansafara add hallmark taste-skill --scope project
```

Result:

```txt
.agents/skills/hallmark/SKILL.md
.agents/skills/taste-skill/SKILL.md
AGENTS.md routing block updated
ai-stack.lock.json updated
```

### New project setup

```bash
mansafara init --new --profile company-profile
```

Result:

```txt
Profile-based setup is generated even if source code does not exist yet.
Later, user runs:

mansafara audit --apply
mansafara sync
```

### Update docs

OpenCode:

```txt
/update-docs
```

Codex:

```txt
Use the update-docs skill.
```

CLI:

```bash
mansafara docs update
```

---

## 34. Immediate Next Step

Create repository:

```bash
mkdir mansafara-ai-kit
cd mansafara-ai-kit
pnpm init
pnpm add commander @clack/prompts picocolors zod execa fs-extra fast-glob
pnpm add -D typescript tsx tsdown vitest vitepress @types/node @types/fs-extra
```

Implement in order:

```txt
1. package.json
2. tsconfig.json
3. tsdown.config.ts
4. src/cli.ts
5. commands/doctor.ts
6. commands/init.ts with --dry-run
7. utils/logger.ts
8. core/writer.ts
9. core/managed-block.ts
10. core/lockfile.ts
11. adapters/shared.ts
12. adapters/opencode.ts
13. adapters/codex.ts
14. packs/caveman.ts
15. packs/rtk.ts
16. tests/fixtures/*
17. VitePress docs
```
