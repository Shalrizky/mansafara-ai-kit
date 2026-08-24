import { Command, Option } from "commander";
import * as p from "@clack/prompts";
import { createSetupPlan, createSetupPlanAsync, type BuildPlanOptions } from "../core/planner.js";
import { applyOperationPlan, migrateLegacyState, previewOperationPlan, type FileChange } from "../core/operations.js";
import { detectLegacyState } from "../core/config.js";
import { scanEnvironment, detectExistingSetup } from "../core/detect.js";
import { detectRtkState, detectCavemanState } from "../core/reducer-detect.js";
import type { MansaPackId, MansaTargetSelection, TokenReducerId } from "../core/types.js";
import { isMansaPackId } from "../packs/index.js";
import { logger, symbols, printBanner } from "../utils/logger.js";
import { fixCavemanWindowsPath } from "../packs/caveman.js";
import { printJson, resolveCommandCwd, shouldSkipInstall, type CommonWriteOptions } from "../core/cli-options.js";
import {
  confirmNativeCommand,
  promptConflict,
  promptExistingSetup,
  promptNativeFailure,
  promptPacks,
  promptRtkInstall,
  promptTarget,
  promptTokenReducers
} from "../core/prompts.js";

export type InitOptions = BuildPlanOptions & CommonWriteOptions & {
  migrateLegacy?: boolean;
  packs?: MansaPackId[];
  tokenReducers?: TokenReducerId[];
};

export function createInitPlan(options: InitOptions = {}) {
  return createSetupPlan(options);
}

export async function previewInitPlan(rootDir: string, options: InitOptions = {}) {
  return previewOperationPlan(rootDir, createInitPlan(options));
}

export function registerInitCommand(program: Command): void {
  program
    .command("init")
    .description("Initialize safe Mansafara v1 setup for this project.")
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]).default("both"))
    .option("--packs <packs>", "Comma-separated v1 packs.", "superpowers,hallmark")
    .option("--token-reducers <reducers>", "Comma-separated token reducers: rtk,caveman.")
    .option("--skip-token-reducer", "Do not add RTK or Caveman guidance.")
    .option("--migrate-legacy", "Back up legacy ai-stack state before writing v1 state.")
    .option("--cwd <path>", "Run against a specific project directory.")
    .option("--dry-run", "Preview without writing files or running installers.")
    .option("--yes", "Accept safe defaults; unmanaged conflicts still block writes.")
    .option("--force", "Accepted for future backup-and-replace flow; unmanaged conflicts still block writes in this implementation.")
    .option("--verbose", "Show validation details.")
    .option("--json", "Print machine-readable result.")
    .option("--no-install", "Generate config/files only. Do not run external install commands.")
    .action(async (options: Record<string, string | boolean>) => {
      await runInit(options);
    });
}

async function runInit(options: Record<string, string | boolean>): Promise<void> {
  const cwd = resolveCommandCwd(typeof options.cwd === "string" ? { cwd: options.cwd } : {});
  const interactive = !options.yes && !options.dryRun && !options.json;

  // Step 1: Intro
  if (!options.json) {
    printBanner();
  }
  if (interactive) {
    p.intro("Setup");
    logger.info("No files will be changed until you confirm the plan.");
    logger.info("");
  }

  // Step 2: Environment scan — detects tools installed on this machine (PATH),
  // not project config. "found" means the CLI/binary is available globally.
  const env = await scanEnvironment();
  if (interactive || options.verbose) {
    logger.step("Scanning environment (tools installed on this machine)");
    for (const [tool, path] of Object.entries(env)) {
      if (path) logger.success(`${tool}: available`);
      else if (tool === "cargo" || tool === "rtk") logger.warn(`${tool}: not installed`);
      else logger.info(`  ${tool}: not installed`);
    }
    logger.info("");
  }

  // Step 3: Existing setup detection (this project only)
  const existing = await detectExistingSetup(cwd);
  if (interactive && (existing.hasConfig || existing.hasLockfile)) {
    logger.step("Existing Mansafara setup found in this project");
    if (existing.hasOpenCode) logger.success("OpenCode config detected in project");
    if (existing.hasCodex) logger.success("Codex config detected in project");
    if (existing.hasAgentsSkills) logger.success(".agents/skills/ found in project");
    logger.info("");

    const action = await promptExistingSetup();
    if (!action || action === "cancel") {
      logger.info("Setup cancelled. No files changed.");
      return;
    }
    if (action === "validate") {
      logger.info("Run: mansa doctor");
      return;
    }
  }

  // Step 4: Legacy detection
  const legacy = await detectLegacyState(cwd);
  if ((legacy.config || legacy.lock) && !options.yes && !options.migrateLegacy) {
    logger.warn("Legacy ai-stack state found. Re-run with --migrate-legacy or --yes to skip.");
    process.exitCode = 1;
    return;
  }

  // Step 5: Token reducer selection
  // RTK and Caveman are global-only tools (per upstream docs):
  //   - RTK installs hooks to ~/.claude/ (Claude Code) — global
  //   - Caveman plugin installs to ~/.config/opencode/ — global
  // No project/global scope prompt: scope is always implicitly global for
  // installers, while AGENTS.md guidance is always tracked in this project.
  let tokenReducers: TokenReducerId[] = [];
  const rtkScope: Array<"global" | "project"> = ["global"];
  const cavemanScope: Array<"global" | "project"> = ["global"];
  let skipReducers = Boolean(options.skipTokenReducer);

  if (!skipReducers && interactive) {
    const reducers = await promptTokenReducers();
    if (reducers === null) { logger.info("Setup cancelled."); return; }
    tokenReducers = reducers;

    if (tokenReducers.includes("rtk")) {
      logger.info("");
      logger.info("  RTK installs globally to ~/.claude/ (Claude Code hook).");
      logger.info("  For OpenCode/Codex: use `rtk <command>` as a wrapper in your terminal.");
      logger.info("  An AGENTS.md guidance block will be tracked in this project.");
      logger.info("");
      const rtkState = await detectRtkState();
      if (rtkState.binaryFound && rtkState.gainOk) {
        logger.success("RTK already installed and validated");
      } else if (rtkState.wrongBinary) {
        logger.warn("RTK binary found but `rtk gain` failed (wrong package?)");
      } else if (!rtkState.binaryFound) {
        const choice = await promptRtkInstall(rtkState.cargoFound);
        if (choice === "cancel") { logger.info("Setup cancelled."); return; }
        if (choice === "skip") tokenReducers = tokenReducers.filter((r) => r !== "rtk");
      }
    }

    if (tokenReducers.includes("caveman")) {
      logger.info("");
      logger.info("  Caveman installs globally to ~/.config/opencode/ (plugin + commands).");
      logger.info("  For Codex: installs skills into .agents/skills/ in this project.");
      logger.info("  An AGENTS.md guidance block will be tracked in this project.");
      logger.info("");
      const caveState = await detectCavemanState(cwd);
      const installed: string[] = [];
      if (caveState.openCodeGlobal) installed.push("OpenCode global");
      if (caveState.openCodeProject) installed.push("OpenCode project");
      if (caveState.codexGlobal) installed.push("Codex global");
      if (caveState.codexProject) installed.push("Codex project");
      if (installed.length > 0) {
        logger.success(`Caveman already detected: ${installed.join(", ")}`);
      }
    }
  } else if (!skipReducers) {
    tokenReducers = parseTokenReducers(String(options.tokenReducers ?? ""));
  }

  // Step 6: Target selection
  let target: MansaTargetSelection;
  if (interactive) {
    const t = await promptTarget(options.target as MansaTargetSelection | undefined);
    if (t === null) { logger.info("Setup cancelled."); return; }
    target = t;
  } else {
    target = (options.target as MansaTargetSelection) ?? "both";
  }

  // Step 7: Pack selection
  let packs: MansaPackId[];
  if (interactive) {
    const p2 = await promptPacks(parsePacks(String(options.packs ?? "superpowers,hallmark")));
    if (p2 === null) { logger.info("Setup cancelled."); return; }
    packs = p2;
  } else {
    packs = parsePacks(String(options.packs ?? "superpowers,hallmark"));
  }

  // Step 8: Build plan (async = source fetch)
  const planOptions: BuildPlanOptions = {
    target,
    packs,
    tokenReducers: skipReducers ? [] : tokenReducers,
    rtkScope,
    cavemanScope
  };

  let plan;
  if (interactive) {
    const spinner = p.spinner();
    spinner.start("Fetching pack sources and building plan");
    plan = await createSetupPlanAsync(cwd, planOptions);
    spinner.stop("Plan ready");
  } else if (options.dryRun) {
    plan = createSetupPlan(planOptions);
  } else {
    plan = await createSetupPlanAsync(cwd, planOptions);
  }

  // Step 9: Preview
  const previews = await previewOperationPlan(cwd, plan);
  if (options.json) {
    printJson({ command: "init", dryRun: Boolean(options.dryRun), cwd, previews });
    if (options.dryRun) return;
  }

  if (options.dryRun) {
    logger.title("Mansafara init \u2014 DRY RUN");
    logger.item("Project", cwd);
    logger.info("No files will be changed. No install commands will be executed.");
    logger.info("");
    printPreviews(previews);
    return;
  }

  // Compact summary (no per-file dump — that comes during apply)
  logger.info("");
  logger.item("Project", cwd);
  const summary = summarizePreviews(previews);
  logger.step(`Plan: ${summary.create} create, ${summary.update} update, ${summary.skip} skip, ${summary.native} native command(s)`);
  logger.info("");

  // Step 10: Confirmation
  if (interactive) {
    const confirm = await p.confirm({ message: "Apply these changes?", initialValue: true });
    if (p.isCancel(confirm) || !confirm) {
      logger.info("Setup cancelled. No files changed.");
      return;
    }
  }

  // Legacy migration
  if (legacy.config || legacy.lock) {
    if (options.migrateLegacy) {
      const migrated = await migrateLegacyState(cwd);
      for (const file of migrated) logger.change("create", file, "legacy backup");
    } else {
      logger.warn("Legacy state skipped; legacy files were not deleted.");
    }
  }

  // Step 11: Execute with live file-change notifications
  const runNative = !shouldSkipInstall(options) && (interactive || Boolean(options.yes));
  if (!runNative && plan.operations.some((op) => op.type === "nativeCommand")) {
    logger.warn("Native installers skipped. Re-run with --yes or use interactive mode.");
  }

  logger.info("");
  logger.step("Applying changes");
  let nativeSpinner: ReturnType<typeof p.spinner> | null = null;
  const result = await applyOperationPlan(cwd, plan, {
    runNativeCommands: runNative,
    force: Boolean(options.force),
    verbose: Boolean(options.verbose),
    onChange: (change) => {
      logger.change(change.action, change.path, change.description);
    },
    onConflict: interactive ? async (path) => promptConflict(path) : undefined,
    onApproveNative: interactive
      ? async (cmd, args) => confirmNativeCommand(`${cmd} ${args.join(" ")}`)
      : undefined,
    onNativeStart: interactive
      ? (cmd, args) => {
          nativeSpinner = p.spinner();
          nativeSpinner.start(`Running ${cmd} ${args.join(" ")}`);
        }
      : (cmd, args) => logger.step(`Running ${cmd} ${args.join(" ")}`),
    onNativeEnd: interactive
      ? async (cmd, args, outcome) => {
          nativeSpinner?.stop(`${outcome === "ok" ? "Done" : "Skipped"}: ${cmd} ${args.join(" ")}`);
          nativeSpinner = null;
          // Windows post-install: move caveman from %APPDATA% to ~/.config/opencode/
          if (outcome === "ok" && args.some((a) => a.includes("caveman"))) {
            const moved = await fixCavemanWindowsPath();
            if (moved.length > 0) {
              logger.success(`Caveman files moved to ~/.config/opencode/ (${moved.length} items)`);
            }
          }
        }
      : async (cmd, args, outcome) => {
          logger.success(`${outcome === "ok" ? "Done" : "Skipped"}: ${cmd} ${args.join(" ")}`);
          if (outcome === "ok" && args.some((a) => a.includes("caveman"))) {
            await fixCavemanWindowsPath();
          }
        },
    onNativeFailure: interactive
      ? async (cmd, args, message) => {
          nativeSpinner?.stop(`Failed: ${cmd} ${args.join(" ")}`);
          nativeSpinner = null;
          return promptNativeFailure(`${cmd} ${args.join(" ")}`, message);
        }
      : undefined,
    onProgress: (msg) => logger.info(`  ${symbols.active} ${msg}`)
  });

  // Step 12: Summary
  logger.info("");
  logger.success(`Done. ${result.written.length} file(s) written.`);
  logger.item("Project root", cwd);
  if (result.nativeCommands.length > 0) {
    logger.info("Native commands executed:");
    for (const cmd of result.nativeCommands) logger.list(cmd);
  }
  if (result.backups.length > 0) {
    logger.info("Backups created:");
    for (const b of result.backups) logger.list(b);
  }
  logger.info("");
  logger.info("Next: mansa doctor");

  if (interactive) p.outro("Setup complete.");
}

function parsePacks(value: string): MansaPackId[] {
  return value.split(",").map((part) => part.trim()).filter(isMansaPackId);
}

function parseTokenReducers(value: string): TokenReducerId[] {
  return value.split(",").map((part) => part.trim()).filter((part): part is TokenReducerId => part === "rtk" || part === "caveman");
}

function printPreviews(previews: Array<{ action: string; path: string; description?: string }>): void {
  for (const preview of previews) {
    const action = preview.action === "native-command" ? "native" : preview.action;
    const mapped = action === "create" ? "create" : action === "update" ? "update" : action === "delete" ? "delete" : "skip";
    logger.change(mapped as "create" | "update" | "skip" | "delete", preview.path, preview.description);
  }
}

function summarizePreviews(previews: Array<{ action: string }>): { create: number; update: number; skip: number; native: number } {
  let create = 0, update = 0, skip = 0, native = 0;
  for (const preview of previews) {
    if (preview.action === "create") create += 1;
    else if (preview.action === "update") update += 1;
    else if (preview.action === "native-command") native += 1;
    else skip += 1;
  }
  return { create, update, skip, native };
}
