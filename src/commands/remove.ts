import { Command } from "commander";
import * as p from "@clack/prompts";
import fs from "fs-extra";
import { dirname } from "node:path";
import { createMansaConfig, readMansaConfig, serializeMansaConfig } from "../core/config.js";
import { createRemovePlan } from "../core/planner.js";
import { resolveInsideRoot } from "../core/paths.js";
import { logger } from "../utils/logger.js";
import { printJson, resolveCommandCwd, type CommonWriteOptions } from "../core/cli-options.js";
import { confirmNativeCommand } from "../core/prompts.js";
import { execa } from "execa";

const NATIVE_UNINSTALL: Record<string, { command: string; args: string[]; description: string }> = {
  rtk: { command: "cargo", args: ["uninstall", "rtk"], description: "Uninstall RTK binary via Cargo" },
  caveman: { command: "npx", args: ["-y", "github:JuliusBrussee/caveman", "--", "--uninstall"], description: "Uninstall Caveman via upstream uninstaller" }
};

export async function removePacks(rootDir: string, packNames: string[], dryRun = false): Promise<string[]> {
  const plan = await createRemovePlan(rootDir, packNames);
  const changed: string[] = [];

  for (const operation of plan.operations) {
    if (operation.type !== "deleteFile") continue;
    logger.change("delete", operation.path, operation.description);
    if (!dryRun) {
      await fs.remove(resolveInsideRoot(rootDir, operation.path));
      changed.push(operation.path);
    }
  }

  if (!dryRun) {
    const existingConfig = await readMansaConfig(rootDir);
    const remainingPacks = (existingConfig?.packs ?? []).filter((pack) => !packNames.includes(pack));
    const configPath = resolveInsideRoot(rootDir, "mansa.config.json");
    const lockPath = resolveInsideRoot(rootDir, "mansa.lock.json");
    await fs.ensureDir(dirname(configPath));
    await fs.writeFile(configPath, serializeMansaConfig(createMansaConfig({ packs: remainingPacks })), "utf8");
    await fs.writeFile(lockPath, plan.lockfileContent, "utf8");
    changed.push("mansa.config.json", "mansa.lock.json");
  }

  return changed;
}

async function runNativeUninstall(packName: string, interactive: boolean, dryRun: boolean): Promise<string | null> {
  const native = NATIVE_UNINSTALL[packName];
  if (!native) return null;

  const cmdStr = `${native.command} ${native.args.join(" ")}`;
  if (dryRun) {
    logger.info(`  Would run: ${cmdStr}`);
    return null;
  }

  if (interactive) {
    const approved = await confirmNativeCommand(cmdStr);
    if (!approved) {
      logger.warn(`Skipped: ${cmdStr}`);
      return null;
    }
  }

  try {
    await execa(native.command, native.args, { stdio: "inherit" });
    logger.success(`Ran: ${cmdStr}`);
    return cmdStr;
  } catch {
    logger.error(`Failed: ${cmdStr}`);
    return null;
  }
}

export function registerRemoveCommand(program: Command): void {
  program
    .command("remove")
    .description("Remove lockfile-owned Mansafara pack files.")
    .argument("<pack...>", "Packs to remove.")
    .option("--cwd <path>", "Run against a specific project directory.")
    .option("--dry-run", "Preview without deleting files.")
    .option("--yes", "Accepted for guarded non-interactive removal.")
    .option("--force", "Accepted for future backup-and-remove flow; changed managed files still block removal in this implementation.")
    .option("--verbose", "Show validation details.")
    .option("--json", "Print machine-readable result.")
    .option("--no-install", "Accepted for write-command flag consistency.")
    .action(async (packNames: string[], options: CommonWriteOptions) => {
      logger.title("Mansafara remove");
      const cwd = resolveCommandCwd(options);
      const interactive = !options.yes && !options.dryRun && !options.json;

      const changed = await removePacks(cwd, packNames, options.dryRun);

      for (const pack of packNames) {
        if (pack === "rtk" || pack === "caveman") {
          await runNativeUninstall(pack, interactive, Boolean(options.dryRun));
        }
      }

      if (options.json) {
        printJson({ command: "remove", dryRun: Boolean(options.dryRun), cwd, packs: packNames, changed });
      }
      if (options.dryRun) logger.info("No files were changed (dry run).");
      else logger.success(`Changed ${changed.length} file(s).`);
    });
}
