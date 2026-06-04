import { Command, Option } from "commander";
import * as p from "@clack/prompts";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import pc from "picocolors";
import { createCodexActions } from "../adapters/codex.js";
import { createGlobalSetupActions, previewGlobalSetupActions, writeGlobalSetupActions } from "../adapters/global.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import { detectProject } from "../audit/detect-project.js";
import { recommendProject } from "../audit/recommend.js";
import { createHybridCompositionPlan } from "../compose/hybrid-composer.js";
import { createDefaultConfig, readProjectConfig, serializeConfig, type ActiveTarget, type AiStackConfig, type PackConfig, type ProjectScope } from "../core/config.js";
import { createEmptyLockfile, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { createPackInstallActions, resolveConsentedInstallSteps, runPackSourceInstalls, type TargetWritePolicy } from "../core/pack-installer.js";
import { resolvePack, isPackName } from "../core/registry.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { createNewProjectProfilePlan, type InitPreset, type NewProjectProfilePlan } from "../init/profiles.js";
import { runInitWizard, type WizardResult } from "../init/wizard.js";
import { logger } from "../utils/logger.js";

export type InitOptions = {
  dryRun?: boolean;
  scope?: "global" | "project" | "both";
  target?: "opencode" | "codex" | "both";
  new?: boolean;
  profile?: string;
  preset?: InitPreset;
  yes?: boolean;
  force?: boolean;
};

export function createInitWriteActions(options: InitOptions = {}) {
  const adapterOptions: AdapterOptions = {
    scope: options.scope ?? "both",
    target: options.target ?? "both"
  };
  const actions = [...createSharedActions(adapterOptions)];

  if (adapterOptions.target === "opencode" || adapterOptions.target === "both") {
    actions.push(...createOpenCodeActions(adapterOptions));
  }

  if (adapterOptions.target === "codex" || adapterOptions.target === "both") {
    actions.push(...createCodexActions(adapterOptions));
  }

  return actions;
}

export async function createGlobalInitPlan(options: InitOptions = {}, homeDir = homedir()): Promise<{
  actions: WriteAction[];
  previews: WritePreview[];
}> {
  const actions = createGlobalSetupActions({ target: options.target ?? "both" });

  return {
    actions,
    previews: await previewGlobalSetupActions(homeDir, actions)
  };
}

async function createInitPlan(options: InitOptions, cwd: string): Promise<{
  config: AiStackConfig;
  actions: WriteAction[];
  previews: WritePreview[];
}> {
  const target = options.target ?? "both";
  const scope = options.scope ?? "both";
  const generatedActions = createInitWriteActions(options);

  const config: AiStackConfig = {
    ...createDefaultConfig(),
    targets: target === "both" ? ["opencode", "codex"] : [target],
    activeTarget: target,
    scope,
    projectMode: "existing"
  };

  const lockfile = generatedActions.reduce(
    (current, action) =>
      upsertManagedFile(current, { path: action.path, pack: inferPackForAction(action.path), scope: "project" }, action.content),
    createEmptyLockfile()
  );

  const actions: WriteAction[] = dedupeActions([
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(lockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ]);

  return {
    config,
    actions,
    previews: await previewWriteActions(cwd, actions)
  };
}

async function createInitWithAuditPlan(options: InitOptions, cwd: string): Promise<{
  config: AiStackConfig;
  actions: WriteAction[];
  previews: WritePreview[];
}> {
  const target = options.target ?? "both";
  const scope = options.scope ?? "both";

  const audit = await detectProject(cwd);
  const recommendation = recommendProject(audit);

  const config: AiStackConfig = {
    ...createDefaultConfig(),
    targets: target === "both" ? ["opencode", "codex"] : [target],
    activeTarget: target,
    scope,
    projectMode: "existing"
  };

  const composition = await createHybridCompositionPlan({
    audit,
    recommendation,
    config,
    cwd
  });

  return {
    config,
    actions: composition.actions,
    previews: composition.previews
  };
}

async function createInitWithPacksPlan(
  options: InitOptions,
  packNames: string[],
  cwd: string
): Promise<{
  config: AiStackConfig;
  actions: WriteAction[];
  previews: WritePreview[];
}> {
  const target = options.target ?? "both";
  const scope = options.scope ?? "both";
  const generatedActions: WriteAction[] = [...createInitWriteActions(options)];

  // Install selected packs
  const context = { target, scope: scope === "both" ? "project" : scope, cwd } as const;
  for (const packName of packNames) {
    if (isPackName(packName)) {
      const pack = resolvePack(packName);
      const writePolicy = targetToWritePolicy(target);
      const packActions = await createPackInstallActions(pack, {
        target,
        scope: context.scope,
        cwd,
        allowTargetWrites: writePolicy,
        writeBundledSkillFallback: resolveConsentedInstallSteps(pack, writePolicy).length === 0
      });
      generatedActions.push(...packActions);
    }
  }

  const config: AiStackConfig = {
    ...createDefaultConfig(),
    targets: target === "both" ? ["opencode", "codex"] : [target],
    activeTarget: target,
    scope,
    projectMode: "existing",
    packs: Object.fromEntries(
      packNames
        .filter(isPackName)
        .map((name) => [name, { enabled: true, scope: "project", mode: "skill" } satisfies PackConfig])
    )
  };

  const lockfile = generatedActions.reduce(
    (current, action) =>
      upsertManagedFile(current, { path: action.path, pack: inferPackForAction(action.path), scope: "project" }, action.content),
    createEmptyLockfile()
  );

  const actions: WriteAction[] = dedupeActions([
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(lockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ]);

  return {
    config,
    actions,
    previews: await previewWriteActions(cwd, actions)
  };
}

export function registerInitCommand(program: Command): void {
  program
    .command("init")
    .description("Initialize Mansafara AI setup for this project.")
    .option("--dry-run", "Preview generated setup without writing files.")
    .addOption(new Option("--scope <scope>", "Setup scope.").choices(["global", "project", "both"]).default("both"))
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]).default("both"))
    .option("--new", "Use new project mode.")
    .option("--profile <profile>", "Use a new-project profile.")
    .addOption(new Option("--preset <preset>", "Use an init preset.").choices(["minimal", "recommended", "full"]))
    .option("--yes", "Accept safe defaults without interactive wizard.")
    .option("--force", "Re-initialize even if setup already exists.")
    .action(async (options: InitOptions) => {
      const cwd = process.cwd();

      // We do not reject early here even if ai-stack.config.json exists.
      // This allows users to run `mansafara init` to update their setup
      // or to initialize the global scope without being blocked.
      const requestedScope = options.scope ?? "both";

      // New project mode
      if (options.new) {
        await handleNewProject(options, cwd);
        return;
      }

      // Non-interactive mode with --yes
      if (options.yes) {
        await handleNonInteractive(options, cwd);
        return;
      }

      // Dry-run with defaults (no wizard)
      if (options.dryRun) {
        await handleDryRun(options, cwd);
        return;
      }

      // Interactive wizard
      await handleInteractive(options, cwd);
    });
}

async function handleNewProject(options: InitOptions, cwd: string): Promise<void> {
  const scope = options.scope ?? "project";

  if (scope === "global") {
    logger.title("Mansafara init — global");
    logger.item("Target", options.target ?? "both");
    const plan = await createGlobalInitPlan(options);

    if (options.dryRun) {
      printPreviews(plan.previews);
      logger.info("No files were changed (dry run).");
      return;
    }

    if (!options.yes) {
      logger.info("Global write mode needs confirmation.");
      logger.info("Run `mansafara init --scope global --target <opencode|codex|both> --yes` to write global tool config.");
      return;
    }

    const results = await writeGlobalSetupActions(homedir(), plan.actions);
    printPreviews(results);
    logger.info("Global setup complete.");
    return;
  }

  const plan = await createNewProjectProfilePlan(
    {
      scope,
      target: options.target ?? "both",
      ...(options.profile ? { profile: options.profile } : {}),
      ...(options.preset ? { preset: options.preset } : {})
    },
    cwd
  );

  logger.title("Mansafara init — new project");
  logger.item("Preset", plan.preset);
  logger.item("Profile", plan.profile ?? "none");

  if (options.dryRun) {
    printPreviews(plan.previews);
    logger.info("No files were changed (dry run).");
    return;
  }

  const installed = await runSourceInstallsForPackNames(plan.packs, options.target ?? "both", "project", cwd);
  if (!installed) {
    logger.error("Init aborted because a selected pack could not be installed from its upstream source. No Mansafara files were written.");
    process.exitCode = 1;
    return;
  }

  const results = await writeActions(cwd, plan.actions);
  printPreviews(results);
  logger.info("New project setup complete.");
}

async function handleNonInteractive(options: InitOptions, cwd: string): Promise<void> {
  logger.title("Mansafara init");
  const scope = options.scope ?? "both";
  logger.item("Scope", scope);
  logger.item("Target", options.target ?? "both");

  if (scope === "global") {
    const plan = await createGlobalInitPlan(options);
    const results = await writeGlobalSetupActions(homedir(), plan.actions);
    printPreviews(results);
    logger.info("Global setup complete.");
    return;
  }

  const hasPackageJson = existsSync(join(cwd, "package.json"));
  let plan: { actions: WriteAction[]; previews: WritePreview[] };

  if (hasPackageJson) {
    logger.info("Auditing existing project...");
    plan = await createInitWithAuditPlan(options, cwd);
  } else {
    plan = await createInitPlan(options, cwd);
  }

  const results = await writeActions(cwd, plan.actions);
  printPreviews(results);

  if (scope === "both") {
    const globalPlan = await createGlobalInitPlan(options);
    const globalResults = await writeGlobalSetupActions(homedir(), globalPlan.actions);
    logger.info("Global tool config:");
    printPreviews(globalResults);
  }

  logger.info("Setup complete.");
}

async function handleDryRun(options: InitOptions, cwd: string): Promise<void> {
  const scope = options.scope ?? "both";

  logger.title("Mansafara init — dry run");
  if (scope !== "global") {
    const plan = await createInitPlan(options, cwd);
    logger.info("Project files that would be generated:");
    printPreviews(plan.previews);
  }

  if (scope === "global" || scope === "both") {
    const globalPlan = await createGlobalInitPlan(options);
    logger.info("Global tool config that would be generated:");
    printPreviews(globalPlan.previews);
  }

  logger.info("No files were changed (dry run).");
}

async function handleInteractive(options: InitOptions, cwd: string): Promise<void> {
  const wizardResult = await runInitWizard(cwd);

  if (!wizardResult) {
    return; // User cancelled
  }

  logger.title("Mansafara init");
  logger.item("Scope", wizardResult.scope);
  logger.item("Target", wizardResult.target);
  if (wizardResult.scope !== "global") {
    logger.item("Project mode", wizardResult.projectMode);
  }
  logger.item("Token saving", wizardResult.tokenSaving);

  if (wizardResult.optionalPacks.length > 0) {
    logger.item("Optional packs", wizardResult.optionalPacks.join(", "));
  }

  logger.item("Risky policy", wizardResult.riskyPolicy);

  // Merge wizard results into options
  const mergedOptions: InitOptions = {
    ...options,
    scope: wizardResult.scope,
    target: wizardResult.target
  };

  // Resolve full pack list from wizard choices
  const allPacks = resolvePacksFromWizard(wizardResult);

  if (wizardResult.scope === "global") {
    if (allPacks.length > 0) {
      const installed = await runSourceInstallsForPackNames(allPacks, wizardResult.target, "global", cwd);
      if (!installed) {
        p.log.warn("Some upstream installs failed (e.g. missing dependencies like Cargo). Continuing with fallback SKILL.md files...");
      }
    }

    const actions = createGlobalSetupActions({ target: wizardResult.target });
    p.log.step(`${actions.length} global config file(s) to generate:`);
    printPreviews(await previewGlobalSetupActions(homedir(), actions));

    const writeSpinner = p.spinner();
    writeSpinner.start("Writing global tool config...");

    const results = await writeGlobalSetupActions(homedir(), actions);
    const written = results.filter((r) => r.written);

    writeSpinner.stop(
      written.length > 0
        ? `${pc.green("✓")} Wrote ${written.length} global config file(s)`
        : "Global config is already up to date"
    );

    printPreviews(results);
    p.log.success(pc.green("Global setup complete."));
    return;
  }

  // 1. Audit (if existing project)
  if (wizardResult.projectMode === "existing") {
    const auditSpinner = p.spinner();
    auditSpinner.start("Auditing project...");

    const audit = await detectProject(cwd);
    const recommendation = recommendProject(audit);

    auditSpinner.stop(`${pc.green("✓")} Audit complete`);

    // Show audit results
    p.log.info([
      `${pc.dim("Package manager:")} ${audit.packageManager}`,
      `${pc.dim("Framework:")}       ${audit.framework}`,
      `${pc.dim("TypeScript:")}      ${audit.language.typescript}`,
      `${pc.dim("Database:")}        ${audit.database}`,
      `${pc.dim("API routes:")}      ${audit.apiRoutes}`
    ].join("\n"));

    if (recommendation.recommendations.length > 0) {
      p.log.info(pc.dim("Recommendations:"));
      for (const rec of recommendation.recommendations) {
        if (rec.kind === "skip") continue;
        logger.list(`${rec.kind.padEnd(7)} ${rec.id} — ${rec.reason}`);
      }
    }
  }

  // 2. Install packs (with individual spinners per pack)
  if (allPacks.length > 0) {
    p.log.step(`Installing ${allPacks.length} pack(s)...`);
    const installed = await runSourceInstallsForPackNames(allPacks, wizardResult.target, "project", cwd);
    if (!installed) {
      p.log.warn("Some upstream installs failed (e.g. missing dependencies like Cargo). Continuing with fallback SKILL.md files...");
    }
  }

  const generatedActions: WriteAction[] = [...createInitWriteActions(mergedOptions)];

  for (const packName of allPacks) {
    if (isPackName(packName)) {
      const pack = resolvePack(packName);
      const writePolicy = targetToWritePolicy(wizardResult.target);
      const consentedSteps = resolveConsentedInstallSteps(pack, writePolicy);
      const hasNpxSkillRoute = consentedSteps.some((step) => step.method === "npx-skill");
      const packActions = await createPackInstallActions(pack, {
        target: wizardResult.target,
        scope: "project",
        cwd,
        allowTargetWrites: writePolicy,
        writeBundledSkillFallback: !hasNpxSkillRoute
      });
      generatedActions.push(...packActions);
    }
  }

  // 3. Build config with all wizard choices applied
  const config: AiStackConfig = {
    ...createDefaultConfig(),
    targets: wizardResult.target === "both" ? ["opencode", "codex"] : [wizardResult.target],
    activeTarget: wizardResult.target,
    scope: wizardResult.scope,
    projectMode: wizardResult.projectMode === "new" ? "new" : "existing",
    packs: Object.fromEntries(
      allPacks
        .filter(isPackName)
        .map((name) => [name, { enabled: true, scope: "project", mode: "skill" } satisfies PackConfig])
    ),
    adapters: {
      opencode: {
        agents: true,
        commands: true,
        plugins: wizardResult.riskyPolicy === "auto"
      },
      codex: {
        agents: true,
        rules: true,
        hooks: wizardResult.riskyPolicy === "auto",
        plugins: wizardResult.riskyPolicy === "auto"
      }
    }
  };

  const lockfile = generatedActions.reduce(
    (current, action) =>
      upsertManagedFile(current, { path: action.path, pack: inferPackForAction(action.path), scope: "project" }, action.content),
    createEmptyLockfile()
  );

  const actions: WriteAction[] = dedupeActions([
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(lockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ]);

  // 4. Preview
  p.log.step(`${actions.length} file(s) to generate:`);
  printPreviews(await previewWriteActions(cwd, actions));

  // 5. Write
  const writeSpinner = p.spinner();
  writeSpinner.start("Writing files...");

  const results = await writeActions(cwd, actions);
  const written = results.filter((r) => r.written);

  writeSpinner.stop(
    written.length > 0
      ? `${pc.green("✓")} Wrote ${written.length} file(s)`
      : "All files are already up to date"
  );

  printPreviews(results);

  if (wizardResult.scope === "both") {
    const globalActions = createGlobalSetupActions({ target: wizardResult.target });
    p.log.step(`${globalActions.length} global config file(s) to generate:`);
    const globalPreviews = await previewGlobalSetupActions(homedir(), globalActions);
    printPreviews(globalPreviews);

    const willOverride = globalPreviews.some((p) => p.action === "update");
    let proceedGlobal = true;

    if (willOverride && !options.yes) {
      const ok = await p.confirm({
        message: "Some global config files already exist and will be overridden. Proceed with global setup?"
      });
      proceedGlobal = !p.isCancel(ok) && Boolean(ok);
    }

    if (proceedGlobal) {
      const globalResults = await writeGlobalSetupActions(homedir(), globalActions);
      const writtenGlobal = globalResults.filter((r) => r.written);
      if (writtenGlobal.length > 0) {
        p.log.success(`Wrote ${writtenGlobal.length} global file(s).`);
      }
    } else {
      p.log.info("Skipped writing global config files.");
    }
  }

  p.log.success(pc.green("Setup complete."));
}

/**
 * Resolve the full list of packs to install based on wizard choices.
 * Combines token-saving packs + optional packs.
 */
function resolvePacksFromWizard(wizard: WizardResult): string[] {
  const packs: string[] = [];

  // Token saving → caveman and/or rtk
  if (wizard.tokenSaving === "recommended") {
    packs.push("caveman", "rtk");
  } else if (wizard.tokenSaving === "minimal") {
    packs.push("caveman");
  }
  // "custom" → no auto packs, user picks manually

  // Optional packs from multiselect
  for (const pack of wizard.optionalPacks) {
    if (!packs.includes(pack)) {
      packs.push(pack);
    }
  }

  return packs;
}

async function runSourceInstallsForPackNames(
  packNames: string[],
  target: ActiveTarget,
  scope: "global" | "project",
  cwd: string
): Promise<boolean> {
  const packs = packNames.filter(isPackName).map((packName) => resolvePack(packName));
  if (packs.length === 0) {
    return true;
  }

  return runPackSourceInstalls(cwd, packs, targetToWritePolicy(target), scope);
}

function targetToWritePolicy(target: ActiveTarget): TargetWritePolicy {
  return {
    opencode: target === "opencode" || target === "both",
    codex: target === "codex" || target === "both"
  };
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}

function dedupeActions(actions: WriteAction[]): WriteAction[] {
  const byPath = new Map<string, WriteAction>();
  for (const action of actions) {
    byPath.set(action.path, action);
  }
  return [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function inferPackForAction(path: string): string {
  if (path === "AGENTS.md") return "target-shared";
  if (path.startsWith(".codex/")) return "target-codex";
  if (path.startsWith(".opencode/")) return "target-opencode";
  if (path.startsWith(".agents/skills/")) {
    const [, , skillName] = path.split("/");
    return `skill-${skillName}`;
  }
  return "init";
}
