import fs from "fs-extra";
import { resolve } from "node:path";
import { upsertManagedBlock } from "./managed-block.js";
import { executePackInstall } from "./source-fetcher.js";
import type { WriteAction } from "./writer.js";
import type { PackDefinition } from "../packs/types.js";
import type { ActiveTarget } from "./config.js";

export type PackInstallContext = {
  target: ActiveTarget;
  scope: "global" | "project";
  cwd: string;
  dryRun?: boolean | undefined;
};

/**
 * Full pack installation:
 *
 * 1. Run upstream install commands (npx skills add, opencode plugin, binary, etc.)
 * 2. Write bundled SKILL.md as fallback if upstream install didn't already create it
 * 3. Update AGENTS.md routing block
 * 4. Update target-specific agent files (OpenCode/Codex)
 *
 * Returns WriteActions for the files Mansafara manages (AGENTS.md, agent files,
 * config tracking). The upstream installer handles its own files.
 */
export async function createPackInstallActions(
  pack: PackDefinition,
  context: PackInstallContext
): Promise<WriteAction[]> {
  const actions: WriteAction[] = [];
  const instructions = pack.installInstructions;

  // 1. Run the real upstream install
  const installResult = await executePackInstall(pack, context.target, context.cwd, {
    dryRun: context.dryRun ?? false
  });

  // 2. Write bundled SKILL.md as fallback if upstream didn't create the file
  const skillPath = resolve(context.cwd, `.agents/skills/${pack.name}/SKILL.md`);
  const skillAlreadyExists = await fs.pathExists(skillPath);

  if (!skillAlreadyExists && instructions?.skillContent) {
    actions.push({
      path: `.agents/skills/${pack.name}/SKILL.md`,
      content: instructions.skillContent,
      description: `${pack.name} skill (bundled fallback)`
    });
  }

  // 3. Update AGENTS.md with routing block
  if (instructions?.agentsMdRouting) {
    const agentsMdPath = resolve(context.cwd, "AGENTS.md");
    const existingContent = (await fs.pathExists(agentsMdPath))
      ? await fs.readFile(agentsMdPath, "utf8")
      : "";

    const routingBody = [
      `## ${titleCase(pack.name)}`,
      "",
      instructions.agentsMdRouting,
      "",
      `Source: https://github.com/${pack.source.repo}`
    ].join("\n");

    const updatedContent = upsertManagedBlock(existingContent, pack.name, routingBody, "markdown");

    actions.push({
      path: "AGENTS.md",
      content: updatedContent,
      description: `AGENTS.md routing for ${pack.name}`
    });
  }

  // 4. Target-specific agent updates
  if (instructions?.agentUpdates) {
    for (const update of instructions.agentUpdates) {
      if (context.target === "opencode" || context.target === "both") {
        const agentPath = `.opencode/agents/${update.agent}.md`;
        const fullPath = resolve(context.cwd, agentPath);
        const existingContent = (await fs.pathExists(fullPath))
          ? await fs.readFile(fullPath, "utf8")
          : createFallbackAgentContent(update.agent, "opencode");

        const updatedContent = upsertManagedBlock(
          existingContent,
          `pack-${pack.name}`,
          update.instruction,
          "markdown"
        );

        actions.push({
          path: agentPath,
          content: updatedContent,
          description: `OpenCode ${update.agent} agent updated with ${pack.name}`
        });
      }

      if (context.target === "codex" || context.target === "both") {
        const agentPath = `.codex/agents/${update.agent}.toml`;
        const fullPath = resolve(context.cwd, agentPath);
        const existingContent = (await fs.pathExists(fullPath))
          ? await fs.readFile(fullPath, "utf8")
          : createFallbackAgentContent(update.agent, "codex");

        const updatedContent = upsertManagedBlock(
          existingContent,
          `pack-${pack.name}`,
          update.instruction,
          "toml"
        );

        actions.push({
          path: agentPath,
          content: updatedContent,
          description: `Codex ${update.agent} agent updated with ${pack.name}`
        });
      }
    }
  }

  return actions;
}

function createFallbackAgentContent(agent: string, target: "opencode" | "codex"): string {
  if (target === "opencode") {
    return `# ${titleCase(agent)}

Read AGENTS.md and Mansafara-generated skills before acting.
`;
  }

  return `name = "${agent}"
description = "Mansafara ${agent} agent."

instructions = """
Read AGENTS.md and Mansafara-generated skills before acting.
"""
`;
}

function titleCase(value: string): string {
  return value
    .split("-")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
