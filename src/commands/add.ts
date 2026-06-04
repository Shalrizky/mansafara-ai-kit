import { Command, Option } from "commander";
import * as p from "@clack/prompts";
import { existsSync } from "node:fs";
import { join } from "node:path";
import pc from "picocolors";
import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions } from "../adapters/shared.js";
import { addPackToConfig, readProjectConfig, serializeConfig, type PackConfig } from "../core/config.js";
import { readProjectLockfile, serializeLockfile, upsertManagedFile, upsertSource } from "../core/lockfile.js";
import { resolvePack } from "../core/registry.js";
import {
  createPackInstallActions,
  hasAnySourceInstallSteps,
  policyToActiveTarget,
  resolveConsentedInstallSteps,
  runPackSourceInstalls,
  type TargetWritePolicy
} from "../core/pack-installer.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export { resolveConsentedInstallSteps };

export type AddOptions = {
  scope?: "global" | "project";
  target?: "opencode" | "codex" | "both";
  mode?: string;
  as?: string;
  dryRun?: boolean;
  yes?: boolean;
  targetWritePolicy?: TargetWritePolicy;
};

export type AddPlan = {
  scope: "global" | "project";
  packs: string[];
  actions: WriteAction[];
  previews: WritePreview[];
  globalPreviewOnly: boolean;
};

export async function createAddPlan(packNames: string[], options: AddOptions = {}, cwd = process.cwd()): Promise<AddPlan> {
  const packs = packNames.map(resolvePack);
  const scope = options.scope ?? "project";

  if (scope === "global") {
    return {
      scope,
      packs: packs.map((pack) => pack.name),
      actions: [],
      previews: [],
      globalPreviewOnly: true
    };
  }

  const config = await readProjectConfig(cwd);
  const lockfile = await readProjectLockfile(cwd);
  
  const generatedActions: WriteAction[] = [];
  const targetWritePolicy = options.targetWritePolicy ?? resolveTargetWritePolicy(cwd, options.target);
  const target = policyToActiveTarget(targetWritePolicy);

  if (targetWritePolicy.opencode && !hasOpenCodeSetup(cwd)) {
    generatedActions.push(...createSharedActions({ scope, target: "opencode" }));
    generatedActions.push(...createOpenCodeActions({ scope, target: "opencode" }));
  }

  if (targetWritePolicy.codex && !hasCodexSetup(cwd)) {
    generatedActions.push(...createSharedActions({ scope, target: "codex" }));
    generatedActions.push(...createCodexActions({ scope, target: "codex" }));
  }

  for (const pack of packs) {
    const consentedSteps = resolveConsentedInstallSteps(pack, targetWritePolicy);
    const hasNpxSkillRoute = consentedSteps.some((step) => step.method === "npx-skill");
    const packActions = await createPackInstallActions(pack, {
      target,
      scope,
      cwd,
      dryRun: options.dryRun ?? false,
      allowTargetWrites: targetWritePolicy,
      writeBundledSkillFallback: !hasNpxSkillRoute
    });
    generatedActions.push(...packActions);
  }

  const dedupedGeneratedActions = dedupeActions(generatedActions);

  const nextConfig = packs.reduce((current, pack) => {
    const packConfig: PackConfig = {
      enabled: true,
      scope,
      mode: options.mode ?? options.as ?? defaultPackMode(pack.type)
    };
    return addPackToConfig(current, pack.name, packConfig);
  }, config);

  // Track sources in lockfile
  let nextLockfile = dedupedGeneratedActions.reduce((current, action) => {
    const pack = findPackForAction(action.path, packs.map((p) => p.name));
    return upsertManagedFile(current, { path: action.path, pack, scope }, action.content);
  }, lockfile);

  for (const pack of packs) {
    nextLockfile = upsertSource(nextLockfile, pack.name, `https://github.com/${pack.source.repo}`, "latest");
  }

  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(nextConfig), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" },
    ...dedupedGeneratedActions
  ];

  return {
    scope,
    packs: packs.map((pack) => pack.name),
    actions,
    previews: await previewWriteActions(cwd, actions),
    globalPreviewOnly: false
  };
}

export function registerAddCommand(program: Command): void {
  program
    .command("add")
    .description("Add one or more Mansafara packs with safe project-local setup.")
    .argument("<pack...>", "Pack names to add.")
    .addOption(new Option("--scope <scope>", "Pack scope.").choices(["project", "global"]).default("project"))
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]))
    .option("--mode <mode>", "Pack mode.")
    .option("--as <type>", "Pack representation type.")
    .option("--dry-run", "Preview what would be installed without running anything.")
    .option("--yes", "Skip interactive prompts and automatically confirm.")
    .action(async (packNames: string[], options: AddOptions) => {
      const cwd = process.cwd();
      const packs = packNames.map(resolvePack);
      const scope = options.scope ?? "project";

      logger.title("Mansafara add");
      logger.item("Packs", packNames.join(", "));

      const targetWritePolicy = options.dryRun
        ? resolveTargetWritePolicy(cwd, options.target)
        : scope === "global"
          ? await promptForGlobalInstallTargets(packs, options.target, options.yes)
          : await promptForTargetWrites(cwd, packs, options.target, options.yes);

      if (!options.dryRun && scope === "project" && shouldAbortProjectAddWithoutTarget(packs, targetWritePolicy)) {
        logger.info("No target setup was selected. Pack add aborted and no files were changed.");
        return;
      }

      let plan: AddPlan;

      if (!options.dryRun && scope === "global") {
        if (!hasAnyInstallSteps(packs, targetWritePolicy)) {
          logger.info("No global install target was selected. No files were changed.");
          return;
        }

        const installed = await runUpstreamInstalls(cwd, packs, "global", targetWritePolicy);
        if (!installed) {
          p.log.warn("Some upstream installs failed. Check the errors above.");
        }

        logger.info("Global install complete. No Mansafara project files were written.");
        return;
      }

      if (!options.dryRun && scope === "project") {
        const installed = await runUpstreamInstalls(cwd, packs, "project", targetWritePolicy);
        if (!installed) {
          p.log.warn("Some upstream installs failed (e.g. upstream repo bugs or missing Cargo). Continuing with fallback SKILL.md files...");
        }

        plan = await createAddPlan(packNames, { ...options, targetWritePolicy }, cwd);
      } else {
        plan = await createAddPlan(packNames, { ...options, targetWritePolicy }, cwd);
      }

      if (plan.globalPreviewOnly) {
        logger.info("Global install preview only. No Mansafara project files would be written.");
        return;
      }

      if (options.dryRun) {
        logger.info(`\n${pc.dim("Managed file changes (dry run):")}`);
        printPreviews(plan.previews);
        return;
      }

      // Write Mansafara managed files (config, lockfile, AGENTS.md, agent files)
      const writeSpinner = p.spinner();
      writeSpinner.start("Writing managed files...");

      const results = await writeActions(cwd, plan.actions);
      const written = results.filter((r) => r.written);

      writeSpinner.stop(
        written.length > 0
          ? `${pc.green("✓")} Wrote ${written.length} managed file(s)`
          : "All files are already up to date"
      );

      printPreviews(results);
    });
}

function defaultPackMode(type: string): string {
  return type === "mcp-tool" ? "mcp" : "skill";
}

function findPackForAction(path: string, packNames: string[]): string {
  if (path === "AGENTS.md") return "target-shared";
  if (path.startsWith(".codex/")) return "target-codex";
  if (path.startsWith(".opencode/")) return "target-opencode";
  const matchingPack = packNames.find((pack) => path.includes(pack));
  if (matchingPack) return `skill-${matchingPack}`;
  return "add";
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}

function hasOpenCodeSetup(cwd: string): boolean {
  return existsSync(join(cwd, ".opencode"));
}

function hasCodexSetup(cwd: string): boolean {
  return existsSync(join(cwd, ".codex"));
}

function resolveTargetWritePolicy(
  cwd: string,
  explicitTarget?: "opencode" | "codex" | "both"
): TargetWritePolicy {
  if (explicitTarget === "opencode") {
    return { opencode: true, codex: false };
  }
  if (explicitTarget === "codex") {
    return { opencode: false, codex: true };
  }
  if (explicitTarget === "both") {
    return { opencode: true, codex: true };
  }

  return {
    opencode: hasOpenCodeSetup(cwd),
    codex: hasCodexSetup(cwd)
  };
}

async function runUpstreamInstalls(
  cwd: string,
  packs: Array<ReturnType<typeof resolvePack>>,
  scope: "global" | "project",
  targetWritePolicy: TargetWritePolicy
): Promise<boolean> {
  return runPackSourceInstalls(cwd, packs, targetWritePolicy, scope);
}

function hasAnyInstallSteps(
  packs: Array<ReturnType<typeof resolvePack>>,
  targetWritePolicy: TargetWritePolicy
): boolean {
  return hasAnySourceInstallSteps(packs, targetWritePolicy);
}

export function shouldAbortProjectAddWithoutTarget(
  packs: Array<ReturnType<typeof resolvePack>>,
  targetWritePolicy: TargetWritePolicy
): boolean {
  const targetSelected = targetWritePolicy.opencode || targetWritePolicy.codex;
  if (targetSelected) {
    return false;
  }

  return packs.some((pack) => {
    const hasSharedSourceInstall = (pack.install.shared?.length ?? 0) > 0;
    const needsAgentTarget = (pack.install.opencode?.length ?? 0) > 0 || (pack.install.codex?.length ?? 0) > 0;

    return needsAgentTarget && !hasSharedSourceInstall;
  });
}

async function promptForGlobalInstallTargets(
  packs: Array<ReturnType<typeof resolvePack>>,
  explicitTarget?: "opencode" | "codex" | "both",
  yes?: boolean
): Promise<TargetWritePolicy> {
  if (explicitTarget || yes) {
    return resolveTargetWritePolicy(process.cwd(), explicitTarget ?? "both");
  }

  const needsAgentTarget = packs.some(
    (pack) =>
      !Boolean(pack.install.shared?.length) &&
      (Boolean(pack.install.opencode?.length) || Boolean(pack.install.codex?.length))
  );

  if (!needsAgentTarget) {
    return { opencode: false, codex: false };
  }

  const choice = await p.select({
    message: "Which agent should the global/native install target?",
    options: [
      { value: "skip", label: "No agent target" },
      { value: "opencode", label: "OpenCode" },
      { value: "codex", label: "Codex" },
      { value: "both", label: "Both OpenCode and Codex" }
    ]
  });

  if (p.isCancel(choice) || choice === "skip") {
    return { opencode: false, codex: false };
  }

  return resolveTargetWritePolicy(process.cwd(), choice);
}

async function promptForTargetWrites(
  cwd: string,
  packs: Array<ReturnType<typeof resolvePack>>,
  explicitTarget?: "opencode" | "codex" | "both",
  yes?: boolean
): Promise<TargetWritePolicy> {
  const needsTargetWrites = packs.some((pack) => (pack.installInstructions?.agentUpdates?.length ?? 0) > 0);

  if (!needsTargetWrites) {
    return { opencode: false, codex: false };
  }

  const detected = resolveTargetWritePolicy(cwd);

  if (!explicitTarget && !detected.opencode && !detected.codex) {
    if (yes) {
      return resolveTargetWritePolicy(cwd, "both");
    }

    const choice = await p.select({
      message: "No OpenCode or Codex setup folder was found. Create minimal target files for this pack?",
      options: [
        { value: "opencode", label: "Create OpenCode files" },
        { value: "codex", label: "Create Codex files" },
        { value: "both", label: "Create both OpenCode and Codex files" }
      ]
    });

    if (p.isCancel(choice)) {
      return { opencode: false, codex: false };
    }

    return resolveTargetWritePolicy(cwd, choice);
  }

  const requested = resolveTargetWritePolicy(cwd, explicitTarget);
  if (yes) {
    return requested;
  }

  const approved = { opencode: false, codex: false };

  if (requested.opencode) {
    const ok = await p.confirm({
      message: detected.opencode
        ? "Allow Mansafara to write into .opencode for this pack?"
        : "No .opencode folder was found. Create minimal OpenCode files for this pack?"
    });
    approved.opencode = !p.isCancel(ok) && Boolean(ok);
  }

  if (requested.codex) {
    const ok = await p.confirm({
      message: detected.codex
        ? "Allow Mansafara to write into .codex for this pack?"
        : "No .codex folder was found. Create minimal Codex files for this pack?"
    });
    approved.codex = !p.isCancel(ok) && Boolean(ok);
  }

  return approved;
}

function dedupeActions(actions: WriteAction[]): WriteAction[] {
  const byPath = new Map<string, WriteAction>();
  for (const action of actions) {
    byPath.set(action.path, action);
  }
  return [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
}
