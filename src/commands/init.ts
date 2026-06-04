import { Command, Option } from "commander";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import { detectProject } from "../audit/detect-project.js";
import { recommendProject } from "../audit/recommend.js";
import { createHybridCompositionPlan } from "../compose/hybrid-composer.js";
import { createDefaultConfig, readProjectConfig, serializeConfig, type ActiveTarget, type AiStackConfig, type PackConfig, type ProjectScope } from "../core/config.js";
import { createEmptyLockfile, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { createPackInstallActions } from "../core/pack-installer.js";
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
      const packActions = await createPackInstallActions(pack, {
        target,
        scope: context.scope,
        cwd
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

      // Check if already initialized
      const hasConfig = existsSync(join(cwd, "ai-stack.config.json"));
      if (hasConfig && !options.force && !options.dryRun) {
        logger.info("Mansafara is already set up in this project.");
        logger.info("Use `mansafara audit --apply` to update, or `mansafara init --force` to re-initialize.");
        return;
      }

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
  const plan = await createNewProjectProfilePlan(
    {
      scope: options.scope ?? "project",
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

  const results = await writeActions(cwd, plan.actions);
  printPreviews(results);
  logger.info("New project setup complete.");
}

async function handleNonInteractive(options: InitOptions, cwd: string): Promise<void> {
  logger.title("Mansafara init");
  logger.item("Scope", options.scope ?? "both");
  logger.item("Target", options.target ?? "both");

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
  logger.info("Setup complete.");
}

async function handleDryRun(options: InitOptions, cwd: string): Promise<void> {
  const plan = await createInitPlan(options, cwd);

  logger.title("Mansafara init — dry run");
  logger.info("Files that would be generated:");
  printPreviews(plan.previews);
  logger.info("No files were changed (dry run).");
}

async function handleInteractive(options: InitOptions, cwd: string): Promise<void> {
  const wizardResult = await runInitWizard(cwd);

  if (!wizardResult) {
    return; // User cancelled
  }

  // Merge wizard results into options
  const mergedOptions: InitOptions = {
    ...options,
    scope: wizardResult.scope,
    target: wizardResult.target
  };

  logger.title("Mansafara init");
  logger.item("Scope", wizardResult.scope);
  logger.item("Target", wizardResult.target);
  logger.item("Project mode", wizardResult.projectMode);
  logger.item("Token saving", wizardResult.tokenSaving);

  if (wizardResult.optionalPacks.length > 0) {
    logger.item("Optional packs", wizardResult.optionalPacks.join(", "));
  }

  // Build plan based on wizard result
  let plan: { actions: WriteAction[]; previews: WritePreview[] };

  if (wizardResult.projectMode === "new") {
    const newPlan = await createNewProjectProfilePlan(
      {
        scope: wizardResult.scope,
        target: wizardResult.target,
        ...(wizardResult.profile ? { profile: wizardResult.profile } : {})
      },
      cwd
    );
    plan = newPlan;
  } else if (wizardResult.optionalPacks.length > 0) {
    plan = await createInitWithPacksPlan(mergedOptions, wizardResult.optionalPacks, cwd);
  } else {
    const hasPackageJson = existsSync(join(cwd, "package.json"));
    if (hasPackageJson) {
      plan = await createInitWithAuditPlan(mergedOptions, cwd);
    } else {
      plan = await createInitPlan(mergedOptions, cwd);
    }
  }

  // Preview
  logger.info("Files to generate:");
  printPreviews(plan.previews);

  // Write
  const results = await writeActions(cwd, plan.actions);

  const written = results.filter((r) => r.written);
  if (written.length > 0) {
    logger.info(`Wrote ${written.length} file(s). Setup complete.`);
  } else {
    logger.info("All files are already up to date.");
  }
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
  if (path.startsWith(".opencode/") || path === "opencode.jsonc") return "target-opencode";
  if (path.startsWith(".agents/skills/")) {
    const [, , skillName] = path.split("/");
    return `skill-${skillName}`;
  }
  return "init";
}
