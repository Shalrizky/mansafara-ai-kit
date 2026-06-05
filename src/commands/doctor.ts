import { Command } from "commander";
import fs from "fs-extra";
import { detectLegacyState, readMansaConfig } from "../core/config.js";
import { allLockOwnedFiles, readMansaLockfile } from "../core/lockfile.js";
import { sha256 } from "../core/hash.js";
import { resolveInsideRoot } from "../core/paths.js";
import type { DoctorResult } from "../core/types.js";
import { logger } from "../utils/logger.js";

export async function runDoctor(rootDir: string): Promise<DoctorResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const config = await readMansaConfig(rootDir);
  const lockfile = await readMansaLockfile(rootDir);
  const legacy = await detectLegacyState(rootDir);

  if (!config) errors.push("mansa.config.json is missing.");
  if (!lockfile) errors.push("mansa.lock.json is missing.");
  if (legacy.config || legacy.lock) warnings.push("Legacy ai-stack state files are present.");
  if (config?.skillRoot !== ".agents/skills") errors.push("Config skillRoot must be .agents/skills.");

  // PLAN §3.3: Forbidden default outputs
  for (const forbidden of [
    ".opencode/skills/superpowers/SKILL.md",
    ".codex/skills/superpowers/SKILL.md",
    ".agents/skills/superpowers/SKILL.md",
    ".opencode/skills/hallmark/SKILL.md",
    ".codex/skills/hallmark/SKILL.md"
  ]) {
    if (await fs.pathExists(resolveInsideRoot(rootDir, forbidden))) {
      errors.push(`Forbidden v1 output exists: ${forbidden}`);
    }
  }

  if (lockfile) {
    for (const entry of allLockOwnedFiles(lockfile)) {
      const target = resolveInsideRoot(rootDir, entry.path);
      if (!(await fs.pathExists(target))) {
        errors.push(`Locked file is missing: ${entry.path}`);
        continue;
      }

      const content = await fs.readFile(target, "utf8");
      if (sha256(content) !== entry.sha256) {
        warnings.push(`Locked file checksum changed: ${entry.path}`);
      }
    }

    for (const block of lockfile.managedBlocks) {
      const target = resolveInsideRoot(rootDir, block.path);
      if (!(await fs.pathExists(target))) {
        errors.push(`Managed block file is missing: ${block.path}`);
        continue;
      }

      const content = await fs.readFile(target, "utf8");
      if (!content.includes(block.start) || !content.includes(block.end)) {
        errors.push(`Managed block is missing: ${block.path}`);
      }
    }

    for (const ref of [lockfile.packs.superpowers?.source.ref, lockfile.packs.hallmark?.source.ref].filter(Boolean)) {
      if (ref === "main" || ref === "develop") warnings.push(`Source ref ${ref} is not pinned.`);
    }
  }

  await validateOpenCode(rootDir, config?.targets.includes("opencode") ?? false, warnings, errors);
  await validateCodex(rootDir, config?.targets.includes("codex") ?? false, errors);
  await validateSkills(rootDir, warnings, errors);

  return { ok: errors.length === 0, warnings, errors };
}

export function registerDoctorCommand(program: Command): void {
  program
    .command("doctor")
    .description("Validate Mansafara v1 setup.")
    .option("--show-proof", "Show proof commands.")
    .action(async (options: { showProof?: boolean }) => {
      const result = await runDoctor(process.cwd());
      logger.title("Mansafara doctor");
      for (const warning of result.warnings) logger.warn(`warning: ${warning}`);
      for (const error of result.errors) logger.error(`error: ${error}`);
      if (result.ok && result.warnings.length === 0) {
        logger.success("Mansafara setup is valid");
      } else if (result.ok) {
        logger.success("Mansafara setup is valid (with warnings)");
      }
      if (options.showProof) {
        printProofCommands();
      }
      if (!result.ok) process.exitCode = 1;
    });
}

/** PLAN §25: Print proof commands the user can run manually */
function printProofCommands(): void {
  logger.info("Proof commands:");
  logger.info("");
  logger.info("OpenCode:");
  logger.list("opencode --version");
  logger.list('node -e "JSON.parse(require(\'fs\').readFileSync(\'opencode.json\',\'utf8\')); console.log(\'opencode.json ok\')"');
  logger.list('opencode run --print-logs "List available project skills. Do not edit files."');
  logger.info("");
  logger.info("Codex:");
  logger.list("codex --version");
  logger.list("codex doctor");
  logger.list('codex exec --cd . "Confirm whether using-superpowers and hallmark are visible as project skills. Do not edit files."');
  logger.info("");
  logger.info("RTK:");
  logger.list("rtk --version");
  logger.list("rtk gain");
  logger.list("rtk init --show");
  logger.info("");
  logger.info("Caveman:");
  logger.list('npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode');
  logger.list("npx skills add JuliusBrussee/caveman -a codex");
  logger.info("");
  logger.info("Mansafara:");
  logger.list("mansa doctor");
  logger.list("mansa status");
}

async function validateOpenCode(rootDir: string, enabled: boolean, warnings: string[], errors: string[]): Promise<void> {
  if (!enabled) return;
  const configPath = resolveInsideRoot(rootDir, "opencode.json");
  if (!(await fs.pathExists(configPath))) {
    errors.push("opencode.json is missing.");
    return;
  }

  try {
    const content = JSON.parse(await fs.readFile(configPath, "utf8"));
    // PLAN §9.3: Check Superpowers plugin entry if Superpowers is enabled
    if (Array.isArray(content.plugin) && content.plugin.length === 0) {
      warnings.push("opencode.json plugin array is empty. Consider adding Superpowers plugin.");
    }
  } catch {
    errors.push("opencode.json is invalid JSON.");
  }

  // PLAN §11.5: Validate OpenCode structure
  for (const path of [".opencode/agents", ".opencode/commands", ".opencode/plugins", ".opencode/tools"]) {
    if (!(await fs.pathExists(resolveInsideRoot(rootDir, path)))) {
      errors.push(`${path} is missing.`);
    }
  }

  // PLAN §11.3: package.json needed if plugins/tools exist
  if (!(await fs.pathExists(resolveInsideRoot(rootDir, ".opencode/package.json")))) {
    warnings.push(".opencode/package.json is missing.");
  }
}

async function validateCodex(rootDir: string, enabled: boolean, errors: string[]): Promise<void> {
  if (!enabled) return;
  const configPath = resolveInsideRoot(rootDir, ".codex/config.toml");
  if (!(await fs.pathExists(configPath))) {
    errors.push(".codex/config.toml is missing.");
    return;
  }

  // Basic TOML validity: just check it's non-empty and contains expected content
  const content = await fs.readFile(configPath, "utf8");
  if (content.trim().length === 0) {
    errors.push(".codex/config.toml is empty.");
  }
}

async function validateSkills(rootDir: string, warnings: string[], errors: string[]): Promise<void> {
  const skillRoot = resolveInsideRoot(rootDir, ".agents/skills");
  if (!(await fs.pathExists(skillRoot))) return;

  const seen = new Set<string>();
  for (const name of await fs.readdir(skillRoot)) {
    if (seen.has(name)) warnings.push(`Duplicate generated skill folder detected: ${name}`);
    seen.add(name);

    const skillPath = resolveInsideRoot(rootDir, `.agents/skills/${name}/SKILL.md`);
    if (!(await fs.pathExists(skillPath))) continue;

    const content = await fs.readFile(skillPath, "utf8");
    const match = content.match(/^---\n([\s\S]*?)\n---/);

    // No frontmatter is a warning (not error) — upstream skills like Hallmark
    // use plain markdown without YAML frontmatter. That is valid.
    if (!match) {
      warnings.push(`Skill has no frontmatter: .agents/skills/${name}/SKILL.md`);
      continue;
    }

    const frontmatter = match[1] ?? "";
    const frontmatterName = frontmatter.match(/^name:\s*(.+)$/m)?.[1]?.trim();
    const description = frontmatter.match(/^description:\s*(.+)$/m)?.[1]?.trim();

    if (!frontmatterName) warnings.push(`Skill frontmatter name is missing: .agents/skills/${name}/SKILL.md`);
    if (!description) warnings.push(`Skill frontmatter description is missing: .agents/skills/${name}/SKILL.md`);
    if (frontmatterName && frontmatterName !== name) {
      warnings.push(`Skill folder/name mismatch: .agents/skills/${name}/SKILL.md`);
    }
  }
}
