import type { Recommendation } from "../audit/recommend.js";
import type { WriteAction } from "../core/writer.js";

const sharedSkillIds = new Set(["code-review", "update-docs"]);

export function createAuditSkillActions(recommendations: Recommendation[]): WriteAction[] {
  return recommendations
    .filter((recommendation) => recommendation.kind === "skill")
    .filter((recommendation) => !sharedSkillIds.has(recommendation.id))
    .map((recommendation) => ({
      path: `.agents/skills/${recommendation.id}/SKILL.md`,
      content: createAuditSkillContent(recommendation),
      description: `Audit recommended ${recommendation.id} skill`
    }));
}

function createAuditSkillContent(recommendation: Recommendation): string {
  return `# ${titleCase(recommendation.id)}

${recommendation.reason}

- Use this as a safe project workflow helper.
- Inspect the project before changing files.
- Do not enable hooks, plugins, installers, MCP config, or network actions from this skill.
- Keep changes inside Mansafara-managed project boundaries unless the user explicitly asks otherwise.
`;
}

function titleCase(value: string): string {
  return value
    .split("-")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
