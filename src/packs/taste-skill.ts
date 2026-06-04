import type { PackDefinition } from "./types.js";

export const tasteSkillPack: PackDefinition<"taste-skill"> = {
  name: "taste-skill",
  defaultScope: "project",
  type: "skill",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["taste", "product-quality", "design-variance", "anti-slop"],
  activatesOn: ["react", "vite", "next"],
  enhances: ["designer", "hallmark"],
  source: { repo: "Leonxlnx/taste-skill", type: "github" },
  install: {
    shared: [
      { method: "npx-skill", repo: "Leonxlnx/taste-skill", skill: "design-taste-frontend" }
    ]
  },
  installInstructions: {
    skillContent: `---
name: taste-skill
version: latest
source: https://github.com/Leonxlnx/taste-skill
homepage: https://tasteskill.dev
agent: designer
variant: design-taste-frontend
---

# Taste Skill — Frontend Design Quality

Anti-slop framework enforcing design quality through rules for typography, spacing, motion, and visual density.

## Variants

- \`design-taste-frontend\` — All-rounder for improved layouts, styling, and interactions.
- \`minimalist\` — Clean, whitespace-heavy aesthetic emphasizing content.
- \`brutalist\` — Bold, raw structural approach with high contrast.
- \`soft\` — Premium, luxury-feeling aesthetic with subtle gradients and shadows.

## Design Rules

### Typography
- Use at least 2 font weights per page.
- Line height: 1.5–1.75 for body text.
- Never use default browser fonts.
- Heading hierarchy must be visually distinct.

### Spacing
- Use consistent spacing scale (4px, 8px, 16px, 24px, 32px, 48px, 64px).
- Sections should have varying spacing — not uniform gaps.
- Padding inside cards should relate to overall card size.

### Motion
- All interactive elements should have hover/focus transitions.
- Page transitions should feel smooth, not jarring.
- Loading states should use skeleton screens, not spinners.
- Animations should be 150–300ms for micro-interactions.

### Color
- Use a curated palette, not random CSS colors.
- Dark mode should not just invert — it should be designed separately.
- Contrast ratios must meet WCAG AA at minimum.

## Quality Checks

- Does the UI feel premium, cohesive, and intentional?
- Would a designer approve this layout?
- Are there any elements that feel cheap, inconsistent, or unfinished?
- Does the interaction flow guide the user naturally?

## Source

Upstream: https://github.com/Leonxlnx/taste-skill
Website: https://tasteskill.dev
Install: \`npx -y skills add Leonxlnx/taste-skill --skill "design-taste-frontend"\`
`,
    agentUpdates: [
      {
        agent: "designer",
        instruction: "Use the Taste Skill (.agents/skills/taste-skill/SKILL.md) for design quality. Check typography, spacing, motion, and color. Source: github.com/Leonxlnx/taste-skill."
      }
    ],
    agentsMdRouting: "Route product quality and taste assessment through Taste Skill (Leonxlnx/taste-skill) via Designer agent."
  }
};
