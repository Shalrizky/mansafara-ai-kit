import { execa, type ResultPromise } from "execa";
import fs from "fs-extra";
import { resolve } from "node:path";
import pc from "picocolors";
import type { PackDefinition, TargetInstallStep, PlatformCommand } from "../packs/types.js";
import type { ActiveTarget } from "./config.js";
import { logger } from "../utils/logger.js";

export type InstallStepResult = {
  step: TargetInstallStep;
  success: boolean;
  output?: string;
  error?: string;
};

export type PackInstallResult = {
  pack: string;
  steps: InstallStepResult[];
  allSucceeded: boolean;
};

/**
 * Determine which install steps to run for a pack given the active target.
 */
export function resolveInstallSteps(pack: PackDefinition, target: ActiveTarget): TargetInstallStep[] {
  const steps: TargetInstallStep[] = [];

  // Always run shared steps first
  if (pack.install.shared) {
    steps.push(...pack.install.shared);
  }

  // Then target-specific steps
  if ((target === "opencode" || target === "both") && pack.install.opencode) {
    steps.push(...pack.install.opencode);
  }
  if ((target === "codex" || target === "both") && pack.install.codex) {
    steps.push(...pack.install.codex);
  }

  return steps;
}

/**
 * Execute all install steps for a pack. This is the real installer —
 * it runs `npx skills add`, modifies `opencode.json`, runs binary installers, etc.
 */
export async function executePackInstall(
  pack: PackDefinition,
  target: ActiveTarget,
  cwd: string,
  options: { dryRun?: boolean } = {}
): Promise<PackInstallResult> {
  const steps = resolveInstallSteps(pack, target);
  const results: InstallStepResult[] = [];

  for (const step of steps) {
    if (options.dryRun) {
      logger.list(`${pc.dim("skip")}  ${describeStep(step)} ${pc.dim("(dry run)")}`);
      results.push({ step, success: true });
      continue;
    }

    const result = await executeStep(step, cwd);
    results.push(result);

    if (result.success) {
      logger.list(`${pc.green("✓")} ${describeStep(step)}`);
    } else {
      logger.list(`${pc.red("✗")} ${describeStep(step)}`);
      if (result.error) {
        logger.list(`  ${pc.dim(result.error)}`);
      }
    }
  }

  return {
    pack: pack.name,
    steps: results,
    allSucceeded: results.every((r) => r.success)
  };
}

async function executeStep(step: TargetInstallStep, cwd: string): Promise<InstallStepResult> {
  try {
    switch (step.method) {
      case "npx-skill":
        return await runNpxSkillAdd(step, cwd);
      case "opencode-plugin":
        return await addOpenCodePlugin(step, cwd);
      case "binary-install":
        return await runBinaryInstall(step);
      case "npm-global":
        return await runNpmGlobalInstall(step);
      case "run-command":
        return await runArbitraryCommand(step, cwd);
      case "manual":
        logger.info(step.instructions);
        return { step, success: true };
    }
  } catch (err) {
    return {
      step,
      success: false,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}

/**
 * `npx -y skills add <repo>` — the standard skill installer for AI agents.
 * Downloads SKILL.md from the repo and installs it to `.agents/skills/`.
 */
async function runNpxSkillAdd(
  step: Extract<TargetInstallStep, { method: "npx-skill" }>,
  cwd: string
): Promise<InstallStepResult> {
  const args = ["-y", "skills", "add", step.repo];
  if (step.skill) {
    args.push("--skill", step.skill);
  }

  try {
    const result = await execa("npx", args, { cwd, timeout: 60_000 });
    return { step, success: true, output: result.stdout };
  } catch (err: any) {
    // If npx skills fails, that's OK — pack-installer will still write the
    // bundled SKILL.md as fallback
    return {
      step,
      success: false,
      error: err.shortMessage ?? err.message ?? "npx skills add failed"
    };
  }
}

/**
 * Add a plugin spec to `opencode.json` (or `opencode.jsonc`).
 * e.g. `"superpowers@git+https://github.com/obra/superpowers.git"`
 */
async function addOpenCodePlugin(
  step: Extract<TargetInstallStep, { method: "opencode-plugin" }>,
  cwd: string
): Promise<InstallStepResult> {
  // Try opencode.jsonc first, then opencode.json
  let configPath = resolve(cwd, "opencode.jsonc");
  let exists = await fs.pathExists(configPath);
  if (!exists) {
    configPath = resolve(cwd, "opencode.json");
    exists = await fs.pathExists(configPath);
  }

  if (!exists) {
    // Create minimal opencode.json with the plugin
    const content = JSON.stringify({ plugin: [step.pluginSpec] }, null, 2) + "\n";
    await fs.writeFile(configPath, content, "utf8");
    return { step, success: true, output: `Created ${configPath} with plugin: ${step.pluginSpec}` };
  }

  // Read existing config, strip JSONC comments, parse, add plugin, write back
  let rawContent = await fs.readFile(configPath, "utf8");
  let config: Record<string, any>;
  try {
    // Strip single-line comments for JSONC
    const jsonContent = rawContent.replace(/^\s*\/\/.*$/gm, "");
    config = JSON.parse(jsonContent);
  } catch {
    // If we can't parse, just append to the file
    return {
      step,
      success: false,
      error: `Could not parse ${configPath}. Manually add "${step.pluginSpec}" to the "plugin" array.`
    };
  }

  // Add to plugin array
  if (!Array.isArray(config.plugin)) {
    config.plugin = [];
  }
  if (!config.plugin.includes(step.pluginSpec)) {
    config.plugin.push(step.pluginSpec);
  }

  await fs.writeFile(configPath, JSON.stringify(config, null, 2) + "\n", "utf8");
  return { step, success: true, output: `Added "${step.pluginSpec}" to ${configPath}` };
}

/**
 * Install a binary tool. Picks the right command for the current platform.
 */
async function runBinaryInstall(
  step: Extract<TargetInstallStep, { method: "binary-install" }>
): Promise<InstallStepResult> {
  const platformKey = process.platform === "darwin" ? "macos" : process.platform === "win32" ? "windows" : "linux";

  // Find best match: exact platform first, then "any"
  const match = step.commands.find((c) => c.platform === platformKey) ?? step.commands.find((c) => c.platform === "any");

  if (!match) {
    return {
      step,
      success: false,
      error: `No install method available for ${platformKey}. Available: ${step.commands.map((c) => c.platform).join(", ")}`
    };
  }

  try {
    const result = await execa(match.command, match.args, { timeout: 120_000 });
    return { step, success: true, output: result.stdout };
  } catch (err: any) {
    return {
      step,
      success: false,
      error: `${match.description} failed: ${err.shortMessage ?? err.message}`
    };
  }
}

/**
 * `npm i -g <package>` for MCP tools.
 */
async function runNpmGlobalInstall(
  step: Extract<TargetInstallStep, { method: "npm-global" }>
): Promise<InstallStepResult> {
  try {
    const result = await execa("npm", ["install", "-g", step.packageName], { timeout: 120_000 });
    return { step, success: true, output: result.stdout };
  } catch (err: any) {
    return {
      step,
      success: false,
      error: `npm install -g ${step.packageName} failed: ${err.shortMessage ?? err.message}`
    };
  }
}

/**
 * Run an arbitrary command.
 */
async function runArbitraryCommand(
  step: Extract<TargetInstallStep, { method: "run-command" }>,
  cwd: string
): Promise<InstallStepResult> {
  try {
    const result = await execa(step.command, step.args, { cwd, timeout: 120_000 });
    return { step, success: true, output: result.stdout };
  } catch (err: any) {
    return {
      step,
      success: false,
      error: `${step.description} failed: ${err.shortMessage ?? err.message}`
    };
  }
}

/**
 * Human-readable description of an install step.
 */
function describeStep(step: TargetInstallStep): string {
  switch (step.method) {
    case "npx-skill":
      return `npx -y skills add ${step.repo}${step.skill ? ` --skill "${step.skill}"` : ""}`;
    case "opencode-plugin":
      return `Add OpenCode plugin: ${step.pluginSpec}`;
    case "binary-install": {
      const platformKey = process.platform === "darwin" ? "macos" : process.platform === "win32" ? "windows" : "linux";
      const match = step.commands.find((c) => c.platform === platformKey) ?? step.commands.find((c) => c.platform === "any");
      return match ? match.description : "Install binary";
    }
    case "npm-global":
      return `npm install -g ${step.packageName}`;
    case "run-command":
      return step.description;
    case "manual":
      return "Manual install required";
  }
}
