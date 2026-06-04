import { createManagedBlock } from "../core/managed-block.js";
import type { WriteAction } from "../core/writer.js";

export type AdapterTarget = "shared" | "opencode" | "codex";
export type AdapterScope = "global" | "project" | "both";

export type AdapterOptions = {
  scope: AdapterScope;
  target: Exclude<AdapterTarget, "shared"> | "both";
};

export type GeneratedFileAction = WriteAction & {
  target: AdapterTarget;
};

export function createSharedActions(options: AdapterOptions): GeneratedFileAction[] {
  return [
    {
      target: "shared",
      path: "AGENTS.md",
      content: createManagedBlock("project-base", createAgentsManagedBody(options), "markdown"),
      description: "Shared Mansafara project instructions"
    },
    {
      target: "shared",
      path: ".agents/skills/code-review/SKILL.md",
      content: codeReviewSkill,
      description: "Shared code review workflow skill"
    },
    {
      target: "shared",
      path: ".agents/skills/update-docs/SKILL.md",
      content: updateDocsSkill,
      description: "Shared documentation update workflow skill"
    }
  ];
}

function createAgentsManagedBody(options: AdapterOptions): string {
  return [
    "# Mansafara Project Setup",
    "",
    `Scope: ${options.scope}`,
    `Target: ${options.target}`,
    "",
    "Use the generated skills and target-specific agents as lightweight workflow helpers.",
    "Keep setup safe by default: do not enable hooks, plugins, installers, or network actions without explicit approval.",
    "Prefer native upstream behavior for RTK and Caveman; do not reimplement their engines."
  ].join("\n");
}

const codeReviewSkill = `# Code Review

Use this skill when reviewing source changes.

- Prioritize bugs, regressions, security risks, and missing tests.
- Reference exact files and lines when possible.
- Keep summaries short and put findings first.
- Respect project conventions before suggesting new abstractions.
`;

const updateDocsSkill = `# Update Docs

Use this skill when code, commands, generated setup, or project structure changes.

- Inspect README, AGENTS.md, docs, and relevant package metadata.
- Update only stale or incomplete documentation.
- Keep generated AI setup docs aligned with Mansafara config and lockfile behavior.
- Do not invent features that are not implemented yet.
`;
