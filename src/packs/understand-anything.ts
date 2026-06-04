import type { PackDefinition } from "./types.js";

export const understandAnythingPack: PackDefinition<"understand-anything"> = {
  name: "understand-anything",
  defaultScope: "project",
  type: "audit-tool",
  targets: ["shared", "opencode", "codex"],
  risk: "safe",
  capabilities: ["research", "project-understanding", "knowledge-graph", "visual-dashboard"],
  enhances: ["research-auditor", "brainstorm"],
  source: { repo: "Lum1104/Understand-Anything", type: "github" },
  install: {
    shared: [
      { method: "npx-skill", repo: "Lum1104/Understand-Anything" }
    ]
  },
  installInstructions: {
    skillContent: `---
name: understand-anything
version: latest
source: https://github.com/Lum1104/Understand-Anything
homepage: https://understand-anything.com
agent: research-auditor, brainstorm
---

# Understand Anything — Codebase Comprehension

Deep codebase analysis plugin that builds interactive knowledge graphs, visual dashboards, guided tours, and diff impact analysis.

## Commands

- \`/understand\` — Run the full multi-agent analysis pipeline on your codebase.
- \`/understand-dashboard\` — Open the visual interactive dashboard.
- \`/understand-chat\` — Ask natural language questions about the codebase.
- \`/understand-explain <path>\` — Deep-dive explanation of a specific file or function.
- \`/understand-diff\` — Analyze the impact of recent code changes.

## Analysis Pipeline

1. **Structure scan**: Map all files, directories, and relationships.
2. **Dependency graph**: Build import/export maps and call graphs.
3. **Pattern recognition**: Identify architectural patterns, design decisions.
4. **Knowledge synthesis**: Generate natural language summaries per component.
5. **Visual output**: Produce interactive graphs and dashboards.

## Installation by Target

### OpenCode (Linux/macOS)
\`\`\`bash
curl -fsSL https://raw.githubusercontent.com/Lum1104/Understand-Anything/main/install.sh | bash -s opencode
\`\`\`

### Codex
\`\`\`bash
curl -fsSL https://raw.githubusercontent.com/Lum1104/Understand-Anything/main/install.sh | bash -s codex
\`\`\`

### Windows
\`\`\`powershell
iwr -useb https://raw.githubusercontent.com/Lum1104/Understand-Anything/main/install.ps1 | iex
\`\`\`

## Rules

- Systematically explore unfamiliar codebases before recommending changes.
- Build mental models of how systems work — don't guess.
- Cross-reference documentation, code, and tests for accuracy.
- Use the dashboard for visual exploration of complex architectures.

## Source

Upstream: https://github.com/Lum1104/Understand-Anything
Website: https://understand-anything.com
`,
    agentUpdates: [
      {
        agent: "research-auditor",
        instruction: "Use Understand Anything (.agents/skills/understand-anything/SKILL.md) for deep codebase analysis. Run /understand before proposing major changes. Source: github.com/Lum1104/Understand-Anything."
      }
    ],
    agentsMdRouting: "Route research and project understanding through Understand Anything (Lum1104/Understand-Anything) via Research Auditor agent."
  }
};
