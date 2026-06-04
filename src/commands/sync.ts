import { Command } from "commander";
import { logger } from "../utils/logger.js";

export type SyncOptions = {
  dryRun?: boolean;
  dry?: boolean;
};

export type SyncPlan = {
  command: "sync";
  previewOnly: true;
  actions: string[];
};

export function createSyncPlan(): SyncPlan {
  return {
    command: "sync",
    previewOnly: true,
    actions: [
      "Read Mansafara config and lockfile.",
      "Compare managed files with configured targets and packs.",
      "Prepare future sync actions without writing files in Phase 10."
    ]
  };
}

export function registerSyncCommand(program: Command): void {
  program
    .command("sync")
    .description("Preview Mansafara config and generated file sync.")
    .option("--dry-run", "Preview sync without writing files.")
    .option("--dry", "Alias for --dry-run.")
    .action((options: SyncOptions) => {
      if (!isDry(options)) {
        logger.error("Sync writes are deferred. Run `mansafara sync --dry` for now.");
        process.exitCode = 1;
        return;
      }

      const plan = createSyncPlan();

      logger.title("Mansafara sync dry run");
      for (const action of plan.actions) {
        logger.list(action);
      }
      logger.info("No files were written.");
    });
}

function isDry(options: SyncOptions): boolean {
  return options.dryRun === true || options.dry === true;
}
