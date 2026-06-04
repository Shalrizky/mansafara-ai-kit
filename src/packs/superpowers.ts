import type { PackDefinition } from "./types.js";

export const superpowersPack: PackDefinition<"superpowers"> = {
  name: "superpowers",
  defaultScope: "project",
  type: "skill-pack",
  targets: ["shared", "opencode"],
  risk: "safe",
  capabilities: ["planning", "methodology", "tdd", "subagent-development"],
  enhances: ["brainstorm", "engineer"],
  source: { repo: "obra/superpowers", type: "github" },
  install: {
    shared: [
      { method: "npx-skill", repo: "obra/superpowers" }
    ],
    opencode: [
      { method: "opencode-plugin", pluginSpec: "superpowers@git+https://github.com/obra/superpowers.git" }
    ]
  },
  installInstructions: {
    skillContent: `---
name: superpowers
version: latest
source: https://github.com/obra/superpowers
agent: brainstorm, engineer
---

# Superpowers — Structured Development Methodology

Superpowers enforces a disciplined agentic workflow: brainstorm → plan → execute → verify. It prevents sloppy implementation and ensures every change is intentional.

## Methodology

### 1. Brainstorm
- Ask clarifying questions before committing to an approach.
- Identify assumptions and validate them.
- Consider alternative designs and trade-offs.

### 2. Plan
- Break work into small, focused tasks (2–5 minutes each).
- Each task should have clear acceptance criteria.
- Dependencies between tasks must be explicit.

### 3. Execute
- Use subagent-driven development in isolated Git worktrees.
- One task per subagent — never mix concerns.
- Commit after each verified task.

### 4. Verify
- Strict Red-Green-Refactor TDD cycle.
- Write the failing test first, then implement.
- Run the full test suite before marking complete.

## Key Rules

- **Never skip planning** — always decompose before implementation.
- **First-principles thinking** — evaluate trade-offs, don't cargo-cult.
- **Verify assumptions** — test before committing to an approach.
- **Small increments** — each change should be independently verifiable.

## OpenCode Integration

This skill integrates as an OpenCode plugin. After installation, the plugin
registers skills that OpenCode can load via the \`skill\` tool:

\`\`\`
use skill tool to list skills
use skill tool to load superpowers/brainstorming
\`\`\`

## Source

Upstream: https://github.com/obra/superpowers
OpenCode Install: Add \`"superpowers@git+https://github.com/obra/superpowers.git"\` to \`.opencode/opencode.json\` plugin array.
`,
    agentUpdates: [
      {
        agent: "brainstorm",
        instruction: "Use the Superpowers skill for structured planning. Always brainstorm → plan → execute → verify. Source: github.com/obra/superpowers."
      },
      {
        agent: "engineer",
        instruction: "Use the Superpowers skill for TDD methodology. Write failing test first, then implement. Source: github.com/obra/superpowers."
      }
    ],
    agentsMdRouting: "Route planning and methodology tasks through Superpowers skill (obra/superpowers) via Brainstorm and Engineer agents."
  }
};
