import type { PackDefinition } from "./types.js";

export const eccPack: PackDefinition<"ecc"> = {
  name: "ecc",
  defaultScope: "project",
  type: "skill-pack",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["execution-control", "collaboration", "agent-harness", "security"],
  enhances: ["engineer", "research-auditor"],
  source: { repo: "affaan-m/ECC", type: "github" },
  install: {
    shared: [
      { method: "npx-skill", repo: "affaan-m/ECC" }
    ]
  },
  installInstructions: {
    skillContent: `---
name: ecc
version: latest
source: https://github.com/affaan-m/ECC
homepage: https://ecc.tools
agent: engineer
---

# ECC — Everything Claude Code

Comprehensive agent harness optimization system with 180+ skill files covering coding standards, TDD, security scanning, and multi-step workflows.

## Capabilities

- **AgentShield**: Automated security scanning for SQL injection, hardcoded credentials, and unsafe patterns.
- **State-machine planning**: Define workflows as state machines with explicit transitions.
- **Memory persistence**: Track decisions and context across sessions.
- **Verification loops**: Validate outputs match specifications before marking complete.

## Workflow Rules

1. **Define clear boundaries** for each task before starting.
2. **Verify completion criteria** before marking tasks as done.
3. **Coordinate multi-step workflows** with explicit handoff points.
4. **Track side effects** — log unintended changes for review.
5. **Security-first** — run AgentShield on every code change.

## Skills Included

- Coding standards and style enforcement
- Test-driven development workflows
- Security vulnerability scanning
- Documentation generation
- Code review checklists
- Performance optimization patterns

## Source

Upstream: https://github.com/affaan-m/ECC
Website: https://ecc.tools
Install: \`npx -y skills add affaan-m/ECC\`
`,
    agentUpdates: [
      {
        agent: "engineer",
        instruction: "Use the ECC skill (.agents/skills/ecc/SKILL.md) for execution control. Run AgentShield security checks on code changes. Source: github.com/affaan-m/ECC."
      }
    ],
    agentsMdRouting: "Route execution control and collaboration through ECC skill (affaan-m/ECC) via Engineer agent."
  }
};
