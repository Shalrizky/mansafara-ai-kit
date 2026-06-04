import fs from "fs-extra";
import { resolve } from "node:path";
import { upsertManagedBlock } from "./managed-block.js";
import { createPackSkillActions } from "./registry.js";
import type { WriteAction } from "./writer.js";
import { executePackInstall } from "./source-fetcher.js";
import type { PackDefinition, TargetInstallStep } from "../packs/types.js";
import type { ActiveTarget } from "./config.js";

export type PackInstallContext = {
  target: ActiveTarget;
  scope: "global" | "project";
  cwd: string;
  dryRun?: boolean | undefined;
  allowTargetWrites?: {
    opencode: boolean;
    codex: boolean;
  };
  writeBundledSkillFallback?: boolean;
};

export type TargetWritePolicy = {
  opencode: boolean;
  codex: boolean;
};

export async function runPackSourceInstalls(
  cwd: string,
  packs: PackDefinition[],
  targetWritePolicy: TargetWritePolicy,
  scope: "global" | "project" = "project"
): Promise<boolean> {
  const target = policyToActiveTarget(targetWritePolicy);

  for (const pack of packs) {
    const steps = resolveConsentedInstallSteps(pack, targetWritePolicy);
    if (steps.length === 0) {
      continue;
    }

    const result = await executePackInstall(pack, target, cwd, { scope, steps });
    if (!result.allSucceeded) {
      return false;
    }
  }

  return true;
}

export function resolveConsentedInstallSteps(
  pack: PackDefinition,
  targetWritePolicy: TargetWritePolicy
): TargetInstallStep[] {
  return [
    ...(pack.install.shared ?? []),
    ...(targetWritePolicy.opencode ? pack.install.opencode ?? [] : []),
    ...(targetWritePolicy.codex ? pack.install.codex ?? [] : [])
  ];
}

export function hasAnySourceInstallSteps(packs: PackDefinition[], targetWritePolicy: TargetWritePolicy): boolean {
  return packs.some((pack) => resolveConsentedInstallSteps(pack, targetWritePolicy).length > 0);
}

export function policyToActiveTarget(policy: TargetWritePolicy): ActiveTarget {
  if (policy.opencode && policy.codex) {
    return "both";
  }
  if (policy.codex) {
    return "codex";
  }
  return "opencode";
}

/**
 * Full pack installation:
 *
 * 1. Write bundled SKILL.md files
 * 2. Update AGENTS.md routing block
 * 3. Update target-specific agent files only when explicitly allowed
 *
 * Returns WriteActions for the files Mansafara manages.
 */
export async function createPackInstallActions(
  pack: PackDefinition,
  context: PackInstallContext
): Promise<WriteAction[]> {
  const actions: WriteAction[] = [];
  const instructions = pack.installInstructions;

  // 1. Bundled skills are only fallback content. Source-installed packs should
  // come from their upstream installer instead of Mansafara templates.
  if (context.writeBundledSkillFallback ?? true) {
    for (const action of createPackSkillActions(pack)) {
      if (!(await fs.pathExists(resolve(context.cwd, action.path)))) {
        actions.push(action);
      }
    }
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

  // 3. Target-specific agent updates
  const allowTargetWrites = context.allowTargetWrites ?? { opencode: false, codex: false };
  if (instructions?.agentUpdates) {
    for (const update of instructions.agentUpdates) {
      if (allowTargetWrites.opencode) {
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

      if (allowTargetWrites.codex) {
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
