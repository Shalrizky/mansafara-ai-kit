import type { PackDefinition } from "./types.js";

export const hallmarkPack: PackDefinition<"hallmark"> = {
  name: "hallmark",
  defaultScope: "project",
  type: "skill",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["ui-quality", "design-review"],
  activatesOn: ["react", "vite", "next", "shadcn", "radix"],
  enhances: ["designer", "frontend-ui"],
  source: { repo: "Nutlope/hallmark", type: "github" },
  install: {
    shared: [
      { method: "npx-skill", repo: "Nutlope/hallmark" }
    ]
  },
  installInstructions: {
    skillContent: `---
name: hallmark
version: latest
source: https://github.com/Nutlope/hallmark
homepage: https://usehallmark.com
agent: designer
---

# Hallmark — Anti-AI-Slop Design Skill

Hallmark prevents generic, template-y UI generation. It enforces varied layouts, premium typography, and intentional design decisions.

## Commands

- \`build\` — Generate UI with Hallmark quality standards applied.
- \`study <url|screenshot>\` — Extract design DNA from a reference site or screenshot.
- \`redesign\` — Audit existing UI code and refactor to eliminate slop.
- \`audit\` — Run the full 65+ slop-test gate suite on generated output.

## Design Principles

1. **Commit to a bold aesthetic direction** before writing any code.
2. **Never** use generic purple-gradient hero sections or centered-text-with-CTA templates.
3. **Evaluate every component** for visual hierarchy, spacing, color harmony, and typography.
4. **22 macrostructures** define valid layout patterns — do not invent new ones without justification.
5. **Self-critique pass** — after generating UI, re-evaluate against the slop gates before presenting.

## Slop Gates (65+ checks)

- No default border-radius on everything
- No identical card grids without variation
- No centered text blocks wider than 60ch
- No generic stock-photo placeholder vibes
- No uniform spacing between all sections
- Typography must use at least 2 different weights
- Color palette must be intentional, not random

## Integration

Read this skill before any frontend/UI task. Apply Hallmark rules even when the user doesn't explicitly ask for design quality.

## Source

Upstream: https://github.com/Nutlope/hallmark
Install: \`npx -y skills add Nutlope/hallmark\`
`,
    agentUpdates: [
      {
        agent: "designer",
        instruction: "Use the Hallmark skill (.agents/skills/hallmark/SKILL.md) for all UI generation. Apply slop gates and self-critique. Source: github.com/Nutlope/hallmark."
      }
    ],
    agentsMdRouting: "Route UI quality and design review tasks through Hallmark skill (Nutlope/hallmark) via Designer agent."
  }
};
