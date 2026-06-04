import { execa } from "execa";
import * as p from "@clack/prompts";
import fs from "fs-extra";
import { dirname, join, resolve } from "node:path";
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
 * it runs `npx skills add`, modifies `.opencode/opencode.json`, runs binary installers, etc.
 */
export async function executePackInstall(
  pack: PackDefinition,
  target: ActiveTarget,
  cwd: string,
  options: { dryRun?: boolean; scope?: "global" | "project"; steps?: TargetInstallStep[] } = {}
): Promise<PackInstallResult> {
  const steps = options.steps ?? resolveInstallSteps(pack, target);
  const results: InstallStepResult[] = [];

  for (const step of steps) {
    const description = describeStep(step);

    if (options.dryRun) {
      logger.list(`${pc.dim("skip")}  ${description} ${pc.dim("(dry run)")}`);
      results.push({ step, success: true });
      continue;
    }

    const spin = p.spinner();
    spin.start(`Installing ${pack.name}: ${description}`);

    const result = await executeStep(step, cwd, target, options.scope ?? "project");
    results.push(result);

    if (result.success) {
      spin.stop(`${pc.green("✓")} ${description}`);
    } else {
      spin.stop(`${pc.red("✗")} ${description}`);
      if (result.error) {
        logger.list(`  ${pc.dim(result.error)}`);
      }
      if (step.method === "binary-install") {
        logger.info("Skipping target-specific native setup because the binary install did not complete.");
        break;
      }
    }
  }

  return {
    pack: pack.name,
    steps: results,
    allSucceeded: results.every((r) => r.success)
  };
}

async function executeStep(
  step: TargetInstallStep,
  cwd: string,
  target: ActiveTarget,
  scope: "global" | "project"
): Promise<InstallStepResult> {
  try {
    switch (step.method) {
      case "npx-skill":
        return await runNpxSkillAdd(step, cwd, target, scope);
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
  cwd: string,
  target: ActiveTarget,
  scope: "global" | "project"
): Promise<InstallStepResult> {
  const args = ["-y", "skills", "add", step.repo];
  if (step.skill) {
    args.push("--skill", step.skill);
  }
  for (const agent of targetToSkillAgents(target)) {
    args.push("-a", agent);
  }
  if (scope === "global") {
    args.push("-g");
  }
  args.push("-y");

  const before = await findSkillFiles(cwd);

  try {
    const result = await execa("npx", args, {
      cwd,
      timeout: 120_000,
      shell: process.platform === "win32",
      stdin: "ignore"
    });
    const verification = await verifyNpxSkillInstall(cwd, step, before);
    if (!verification.success) {
      return {
        step,
        success: false,
        error: verification.error
      };
    }

    const output = [verification.output, result.stdout.trim()].filter(Boolean).join("\n");
    return { step, success: true, output };
  } catch (err: any) {
    return {
      step,
      success: false,
      error: err.shortMessage ?? err.message ?? "npx skills add failed"
    };
  }
}

function targetToSkillAgents(target: ActiveTarget): string[] {
  if (target === "both") {
    return ["opencode", "codex"];
  }

  return [target];
}

async function verifyNpxSkillInstall(
  cwd: string,
  step: Extract<TargetInstallStep, { method: "npx-skill" }>,
  before: Set<string>
): Promise<{ success: true; output: string } | { success: false; error: string }> {
  const after = await findSkillFiles(cwd);
  const added = [...after].filter((path) => !before.has(path));
  const expectedNames = expectedSkillNames(step);
  const expected = [...after].filter((path) =>
    expectedNames.some((name) => normalizedPath(path).includes(`/skills/${name}/skill.md`))
  );

  if (expected.length > 0) {
    return { success: true, output: `Installed skill file: ${expected.join(", ")}` };
  }

  if (added.length > 0) {
    return { success: true, output: `Installed skill file: ${added.join(", ")}` };
  }

  return {
    success: false,
    error: `skills add exited successfully, but no project skill file was found under .agents/skills, .opencode/skills, or .codex/skills.`
  };
}

function expectedSkillNames(step: Extract<TargetInstallStep, { method: "npx-skill" }>): string[] {
  const repoName = step.repo.split("/").pop() ?? step.repo;
  const normalizedRepo = normalizeSkillName(repoName);
  return [...new Set([step.skill ? normalizeSkillName(step.skill) : null, normalizedRepo].filter(Boolean) as string[])];
}

function normalizeSkillName(value: string): string {
  return value.trim().toLowerCase().replace(/_/g, "-");
}

function normalizedPath(value: string): string {
  return value.replaceAll("\\", "/").toLowerCase();
}

async function findSkillFiles(cwd: string): Promise<Set<string>> {
  const roots = [".agents/skills", ".opencode/skills", ".codex/skills"];
  const files = new Set<string>();

  for (const root of roots) {
    const absoluteRoot = resolve(cwd, root);
    if (!(await fs.pathExists(absoluteRoot))) {
      continue;
    }

    for (const file of await walkFiles(absoluteRoot)) {
      if (file.toLowerCase().endsWith("skill.md")) {
        files.add(relativeProjectPath(cwd, file));
      }
    }
  }

  return files;
}

async function walkFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walkFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

function relativeProjectPath(cwd: string, path: string): string {
  const absoluteCwd = resolve(cwd);
  const absolutePath = resolve(path);
  return absolutePath.slice(absoluteCwd.length + 1).replaceAll("\\", "/");
}

/**
 * Add a plugin spec to `.opencode/opencode.json` and install it through
 * `.opencode/package.json`.
 * e.g. `"superpowers@git+https://github.com/obra/superpowers.git"`
 */
async function addOpenCodePlugin(
  step: Extract<TargetInstallStep, { method: "opencode-plugin" }>,
  cwd: string
): Promise<InstallStepResult> {
  const openCodeDir = resolve(cwd, ".opencode");
  const configPath = join(openCodeDir, "opencode.json");
  const packagePath = join(openCodeDir, "package.json");
  const packageLockPath = join(openCodeDir, "package-lock.json");
  const configBackup = await readOptionalFile(configPath);
  const packageBackup = await readOptionalFile(packagePath);
  const packageLockBackup = await readOptionalFile(packageLockPath);

  await fs.ensureDir(openCodeDir);

  try {
    if (!(await fs.pathExists(configPath))) {
      const content = JSON.stringify({ plugin: [step.pluginSpec] }, null, 2) + "\n";
      await fs.writeFile(configPath, content, "utf8");
      await installOpenCodePluginPackage(openCodeDir, step.pluginSpec);
      const verification = await verifyOpenCodePluginInstall(openCodeDir, step);
      if (!verification.success) {
        throw new Error(verification.error);
      }
      return { step, success: true, output: verification.output };
    }

    // Read existing config, strip JSONC comments, parse, add plugin, write back
    let rawContent = await fs.readFile(configPath, "utf8");
    let config: Record<string, any>;
    try {
      // Strip single-line comments for JSONC
      const jsonContent = rawContent.replace(/^\s*\/\/.*$/gm, "");
      config = JSON.parse(jsonContent);
    } catch {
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
    await installOpenCodePluginPackage(openCodeDir, step.pluginSpec);
    const verification = await verifyOpenCodePluginInstall(openCodeDir, step);
    if (!verification.success) {
      throw new Error(verification.error);
    }
    return { step, success: true, output: verification.output };
  } catch (err: any) {
    await restoreOptionalFile(configPath, configBackup);
    await restoreOptionalFile(packagePath, packageBackup);
    await restoreOptionalFile(packageLockPath, packageLockBackup);

    return {
      step,
      success: false,
      error: err.shortMessage ?? err.message ?? `Failed to install OpenCode plugin ${step.pluginSpec}`
    };
  }
}

async function installOpenCodePluginPackage(openCodeDir: string, pluginSpec: string): Promise<void> {
  const packagePath = join(openCodeDir, "package.json");
  const dependency = parsePluginDependency(pluginSpec);
  const packageJson = (await fs.pathExists(packagePath))
    ? JSON.parse(await fs.readFile(packagePath, "utf8")) as Record<string, any>
    : {
        private: true,
        type: "module",
        dependencies: {}
      };

  packageJson.private = true;
  packageJson.dependencies = {
    ...(packageJson.dependencies ?? {}),
    [dependency.name]: dependency.version
  };

  await fs.writeFile(packagePath, JSON.stringify(packageJson, null, 2) + "\n", "utf8");

  await execa("npm", ["install"], {
    cwd: openCodeDir,
    timeout: 120_000,
    shell: process.platform === "win32",
    stdin: "ignore"
  });
}

async function verifyOpenCodePluginInstall(
  openCodeDir: string,
  step: Extract<TargetInstallStep, { method: "opencode-plugin" }>
): Promise<{ success: true; output: string } | { success: false; error: string }> {
  const configPath = join(openCodeDir, "opencode.json");
  const packagePath = join(openCodeDir, "package.json");
  const dependency = parsePluginDependency(step.pluginSpec);

  if (!(await fs.pathExists(configPath))) {
    return { success: false, error: `.opencode/opencode.json was not created.` };
  }

  if (!(await fs.pathExists(packagePath))) {
    return { success: false, error: `.opencode/package.json was not created for plugin ${step.pluginSpec}.` };
  }

  const packageJson = JSON.parse(await fs.readFile(packagePath, "utf8")) as Record<string, any>;
  if (packageJson.dependencies?.[dependency.name] !== dependency.version) {
    return {
      success: false,
      error: `.opencode/package.json does not contain dependency ${dependency.name}: ${dependency.version}.`
    };
  }

  return {
    success: true,
    output: `Installed OpenCode plugin files: .opencode/opencode.json, .opencode/package.json`
  };
}

function parsePluginDependency(pluginSpec: string): { name: string; version: string } {
  const gitIndex = pluginSpec.indexOf("@git+");
  if (gitIndex > 0) {
    return {
      name: pluginSpec.slice(0, gitIndex),
      version: pluginSpec.slice(gitIndex + 1)
    };
  }

  return {
    name: pluginSpec,
    version: pluginSpec
  };
}

async function readOptionalFile(path: string): Promise<string | null> {
  return (await fs.pathExists(path)) ? await fs.readFile(path, "utf8") : null;
}

async function restoreOptionalFile(path: string, content: string | null): Promise<void> {
  if (content === null) {
    await fs.remove(path);
    return;
  }

  await fs.ensureDir(dirname(path));
  await fs.writeFile(path, content, "utf8");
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
      error: `No RTK binary install method is configured for ${platformKey}. Use macOS Homebrew with \`brew install rtk\` or install RTK manually from upstream.`
    };
  }

  try {
    const result = await execa(match.command, match.args, {
      timeout: 120_000,
      shell: process.platform === "win32",
      stdin: "ignore"
    });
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
    const result = await execa("npm", ["install", "-g", step.packageName], {
      timeout: 120_000,
      shell: process.platform === "win32",
      stdin: "ignore"
    });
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
    const result = await execa(step.command, step.args, {
      cwd,
      timeout: 120_000,
      shell: process.platform === "win32",
      stdin: "ignore"
    });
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
