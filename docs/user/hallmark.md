# Hallmark

[nutlope/hallmark](https://github.com/nutlope/hallmark) — design skill for Claude Code, Cursor, and Codex that refuses to look AI-generated. Made by Together AI.

## How Mansafara installs it

Mansafara fetches the upstream Hallmark repository and copies the entire skill folder into the shared project skill root:

```txt
.agents/skills/hallmark/
├─ SKILL.md
└─ references/
   ├─ anti-patterns.md
   ├─ assets.md
   ├─ color.md
   ├─ component-cookbook.md
   ├─ contract.md
   ├─ custom-craft.md
   ├─ custom-theme.md
   ├─ design-md.md
   ├─ export-formats.md
   ├─ floating-nav.md
   ├─ hero-enrichment.md
   ├─ imagery-kit.md
   ├─ interaction-and-states.md
   ├─ layout-and-space.md
   ├─ macrostructures.md
   ├─ microinteractions.md
   ├─ motion.md
   ├─ preview-examples.md
   ├─ responsive.md
   ├─ slop-test.md
   ├─ structure.md
   ├─ study.md
   ├─ typography.md
   ├─ components/    (40+ component patterns)
   ├─ genres/        (atmospheric, editorial, modern-minimal, playful)
   ├─ macrostructures/ (21 page structures)
   ├─ themes/        (carnival, cobalt, hum, lumen)
   └─ verbs/         (audit, redesign)
```

That's 100+ real reference files copied directly from upstream.

## Why shared, not native

Hallmark's official install (`npx skills add nutlope/hallmark`) writes to tool-specific dirs (`~/.codex/skills/`, `.cursor/rules/`, etc.). That breaks Mansafara's single-shared-source model where both OpenCode and Codex read from `.agents/skills/`.

Mansafara installs Hallmark by copying the skill content directly into `.agents/skills/hallmark/`. Both OpenCode and Codex pick it up from there — no per-tool registration needed.

## Use

```bash
mansa add hallmark --target both
```

Then in your AI tool:

```
Use the hallmark skill to redesign this landing page.
hallmark audit src/pages/index.html
```

## Verify

```bash
test -f .agents/skills/hallmark/SKILL.md

# Runtime
opencode run --print-logs "Use the hallmark skill to explain its UI design rules. Do not edit files."
codex exec --cd . "Check whether the hallmark skill is available. Do not edit files."
```

## Remove

```bash
mansa remove hallmark
```

Deletes only the lockfile-owned files under `.agents/skills/hallmark/`.

## Update

```bash
mansa add hallmark --target both
```

Re-fetches from upstream and overwrites managed files. If you've manually modified any `.agents/skills/hallmark/` file, Mansafara prompts before replacing it.
