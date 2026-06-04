import { packRegistry, type PackName, type RegistryPackDefinition } from "../packs/index.js";
import type { PackDefinition } from "../packs/types.js";
import { rtkFallbackInstruction } from "../packs/rtk.js";
import type { WriteAction } from "./writer.js";

export { packRegistry, type PackName, type RegistryPackDefinition };

export function resolvePack(name: string): RegistryPackDefinition {
  if (isPackName(name)) {
    return packRegistry[name];
  }

  throw new Error(`Unknown pack: ${name}`);
}

export function isPackName(name: string): name is PackName {
  return Object.hasOwn(packRegistry, name);
}

export function createPackSkillActions(pack: Pick<PackDefinition, "name" | "type" | "capabilities" | "installInstructions">): WriteAction[] {
  if (pack.name === "rtk") {
    return [
      {
        path: ".agents/skills/rtk-token-optimizer/SKILL.md",
        content: createSkillContent("RTK Token Optimizer", rtkFallbackInstruction),
        description: "RTK fallback instruction skill"
      }
    ];
  }

  if (pack.name === "caveman") {
    return [
      {
        path: ".agents/skills/caveman/SKILL.md",
        content: createSkillContent("Caveman", "Use Caveman as a source-first response style skill. Do not rewrite Caveman logic."),
        description: "Caveman passive skill"
      }
    ];
  }

  if (pack.installInstructions?.skillContent) {
    return [
      {
        path: `.agents/skills/${pack.name}/SKILL.md`,
        content: pack.installInstructions.skillContent,
        description: `${pack.name} skill`
      }
    ];
  }

  if (pack.type === "skill" || pack.type === "skill-pack" || pack.type === "audit-tool") {
    return [
      {
        path: `.agents/skills/${pack.name}/SKILL.md`,
        content: createSkillContent(titleCase(pack.name), `Capabilities: ${pack.capabilities.join(", ")}.`),
        description: `${pack.name} skill`
      }
    ];
  }

  return [];
}

function createSkillContent(title: string, body: string): string {
  return `# ${title}

${body}

- Follow AGENTS.md and Mansafara lockfile boundaries.
- Do not enable hooks, plugins, installers, MCP config, or network actions from this skill.
`;
}

function titleCase(value: string): string {
  return value
    .split("-")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
