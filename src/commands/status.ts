import { Command } from "commander";
import { readMansaConfig } from "../core/config.js";
import { allLockOwnedFiles, readMansaLockfile } from "../core/lockfile.js";
import { logger } from "../utils/logger.js";
import { printJson, resolveCommandCwd } from "../core/cli-options.js";

export async function getStatus(rootDir: string) {
  const config = await readMansaConfig(rootDir);
  const lockfile = await readMansaLockfile(rootDir);

  // Per-pack skill counts from lockfile
  const packDetails: Record<string, { fileCount: number; skills: string[] }> = {};
  if (lockfile) {
    for (const [packName, packData] of Object.entries(lockfile.packs)) {
      if (packData) {
        packDetails[packName] = {
          fileCount: packData.files.length,
          skills: packData.skills ?? []
        };
      }
    }
  }

  // Token reducer details from lockfile
  const reducerDetails: Record<string, { enabled: boolean; scope: string[] }> = {};
  if (lockfile) {
    for (const [name, data] of Object.entries(lockfile.tokenReducers)) {
      if (data) {
        reducerDetails[name] = {
          enabled: data.enabled,
          scope: data.scope
        };
      }
    }
  }

  return {
    hasConfig: config !== null,
    hasLockfile: lockfile !== null,
    targets: config?.targets ?? [],
    packs: config?.packs ?? [],
    tokenReducers: config?.tokenReducers ?? [],
    packDetails,
    reducerDetails,
    managedFileCount: lockfile ? allLockOwnedFiles(lockfile).length : 0,
    generatedAt: lockfile?.generatedAt ?? null
  };
}

export function registerStatusCommand(program: Command): void {
  program
    .command("status")
    .description("Show Mansafara v1 project state.")
    .option("--cwd <path>", "Run against a specific project directory.")
    .option("--json", "Print machine-readable output.")
    .action(async (options: { cwd?: string; json?: boolean }) => {
      const cwd = resolveCommandCwd(options);
      const status = await getStatus(cwd);
      if (options.json) {
        printJson(status);
        return;
      }

      logger.title("Mansafara status");
      logger.info("");

      // Targets
      logger.info("Targets:");
      if (status.targets.length === 0) {
        logger.list("none");
      } else {
        for (const target of status.targets) {
          logger.list(target);
        }
      }

      // Project packs with skill count
      logger.info("");
      logger.info("Project packs:");
      if (status.packs.length === 0) {
        logger.list("none");
      } else {
        for (const pack of status.packs) {
          const detail = status.packDetails[pack];
          if (detail && detail.skills.length > 0) {
            logger.list(`${pack}: ${detail.skills.length} shared skills`);
          } else if (detail) {
            logger.list(`${pack}: installed (${detail.fileCount} files)`);
          } else {
            logger.list(`${pack}: configured`);
          }
        }
      }

      // Token reducers
      logger.info("");
      logger.info("Token reducers:");
      if (status.tokenReducers.length === 0) {
        logger.list("none");
      } else {
        for (const reducer of status.tokenReducers) {
          const detail = status.reducerDetails[reducer];
          if (detail) {
            logger.list(`${reducer}: ${detail.scope.join(", ")} (${detail.enabled ? "enabled" : "disabled"})`);
          } else {
            logger.list(`${reducer}: configured`);
          }
        }
      }

      // Managed files summary
      logger.info("");
      logger.item("Managed files", `${status.managedFileCount} files tracked in mansa.lock.json`);
      logger.item("Last updated", status.generatedAt ?? "unknown");
    });
}
