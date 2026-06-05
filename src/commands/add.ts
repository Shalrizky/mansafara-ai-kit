import { Command, Option } from "commander";
import { applyOperationPlan, previewOperationPlan } from "../core/operations.js";
import { createMansaConfig } from "../core/config.js";
import type { MansaPackId, OperationPlan } from "../core/types.js";
import { createPackOperationsSync, createPackOperationsAsync, isMansaPackId } from "../packs/index.js";
import { logger, symbols } from "../utils/logger.js";
import { printJson, resolveCommandCwd, shouldSkipInstall, type CommonWriteOptions } from "../core/cli-options.js";
import { selectTargets } from "../core/paths.js";
import { confirmNativeCommand, promptConflict } from "../core/prompts.js";

export function createAddPlan(packNames: string[], target: "opencode" | "codex" | "both" = "both"): OperationPlan {
  const packs = packNames.filter(isMansaPackId) as MansaPackId[];
  const targets = selectTargets(target);
  return {
    config: createMansaConfig({ target, packs }),
    operations: packs.flatMap((pack) => createPackOperationsSync(pack, targets))
  };
}

export async function createAddPlanAsync(rootDir: string, packNames: string[], target: "opencode" | "codex" | "both" = "both"): Promise<OperationPlan> {
  const packs = packNames.filter(isMansaPackId) as MansaPackId[];
  const targets = selectTargets(target);
  const operations = [];
  for (const pack of packs) {
    operations.push(...(await createPackOperationsAsync(pack, rootDir, targets)));
  }
  return {
    config: createMansaConfig({ target, packs }),
    operations
  };
}

export function registerAddCommand(program: Command): void {
  program
    .command("add")
    .description("Add v1 Mansafara packs.")
    .argument("<pack...>", "Packs to add.")
    .addOption(new Option("--target <target>", "Accepted for CLI compatibility.").choices(["opencode", "codex", "both"]))
    .option("--cwd <path>", "Run against a specific project directory.")
    .option("--dry-run", "Preview without writing files or running installers.")
    .option("--yes", "Accept safe defaults; unmanaged conflicts still block writes.")
    .option("--force", "Accepted for future backup-and-replace flow; unmanaged conflicts still block writes in this implementation.")
    .option("--verbose", "Show validation details.")
    .option("--json", "Print machine-readable result.")
    .option("--no-install", "Generate config/files only. Do not run external install commands.")
    .action(async (packNames: string[], options: CommonWriteOptions & { target?: string }) => {
      const cwd = resolveCommandCwd(options);
      const interactive = !options.yes && !options.dryRun && !options.json;
      const target = options.target === "opencode" || options.target === "codex" || options.target === "both" ? options.target : "both";

      const plan = options.dryRun
        ? createAddPlan(packNames, target)
        : await createAddPlanAsync(cwd, packNames, target);
      const previews = await previewOperationPlan(cwd, plan);
      if (options.json) {
        printJson({ command: "add", dryRun: Boolean(options.dryRun), cwd, packs: packNames, previews });
        if (options.dryRun) return;
      }

      logger.title("Mansafara add");
      logger.item("Project", cwd);

      // Compact summary (full per-file listing happens during apply)
      let create = 0, update = 0, skip = 0, native = 0;
      for (const preview of previews) {
        if (preview.action === "create") create += 1;
        else if (preview.action === "update") update += 1;
        else if (preview.action === "native-command") native += 1;
        else skip += 1;
      }
      logger.step(`Plan: ${create} create, ${update} update, ${skip} skip, ${native} native command(s)`);

      if (options.dryRun) {
        logger.info("");
        for (const preview of previews) {
          const action = preview.action === "native-command" ? "native" : preview.action;
          const mapped = action === "create" ? "create" : action === "update" ? "update" : action === "delete" ? "delete" : "skip";
          logger.change(mapped as "create" | "update" | "skip" | "delete", preview.path, preview.description);
        }
        logger.info("");
        logger.info("No files were changed (dry run).");
        return;
      }

      const runNativeCommands = !shouldSkipInstall(options) && (interactive || Boolean(options.yes));
      if (!runNativeCommands && plan.operations.some((operation) => operation.type === "nativeCommand")) {
        logger.warn("Native installers were skipped. Re-run with --yes, unless --no-install is intended.");
      }

      logger.info("");
      logger.step("Applying changes");
      const result = await applyOperationPlan(cwd, plan, {
        runNativeCommands,
        force: Boolean(options.force),
        verbose: Boolean(options.verbose),
        onChange: (change) => logger.change(change.action, change.path, change.description),
        onConflict: interactive ? async (path) => promptConflict(path) : undefined,
        onApproveNative: interactive
          ? async (cmd, args) => confirmNativeCommand(`${cmd} ${args.join(" ")}`)
          : undefined,
        onProgress: (message) => logger.info(`  ${symbols.active} ${message}`)
      });
      logger.success(`Done. ${result.written.length} file(s) written.`);
      if (result.nativeCommands.length > 0) {
        logger.info("Native commands executed:");
        for (const command of result.nativeCommands) logger.list(command);
      }
    });
}
