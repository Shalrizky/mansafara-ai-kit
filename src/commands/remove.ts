import { Command } from "commander";
import fs from "fs-extra";
import { resolve, dirname } from "node:path";
import { readProjectConfig, removePackFromConfig, serializeConfig } from "../core/config.js";
import { readProjectLockfile, removePackManagedFiles, serializeLockfile } from "../core/lockfile.js";
import { resolvePack } from "../core/registry.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { removeEmptyParentDirs } from "../utils/fs.js";
import { logger } from "../utils/logger.js";

export type RemoveOptions = {
  dryRun?: boolean;
};

export type RemovePlan = {
  packs: string[];
  actions: WriteAction[];
  previews: WritePreview[];
  filesToDelete: string[];
};

export async function createRemovePlan(packNames: string[], cwd = process.cwd()): Promise<RemovePlan> {
  const packs = packNames.map(resolvePack);
  const config = await readProjectConfig(cwd);
  const lockfile = await readProjectLockfile(cwd);

  // Find managed files to delete
  const filesToDelete = lockfile.managedFiles
    .filter((entry) => packs.some((pack) => entry.pack === pack.name || entry.pack === `skill-${pack.name}`))
    .map((entry) => entry.path);

  const nextConfig = packs.reduce((current, pack) => removePackFromConfig(current, pack.name), config);
  const nextLockfile = packs.reduce((current, pack) => removePackManagedFiles(current, pack.name), lockfile);
  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(nextConfig), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" }
  ];

  return {
    packs: packs.map((pack) => pack.name),
    actions,
    previews: await previewWriteActions(cwd, actions),
    filesToDelete
  };
}

export function registerRemoveCommand(program: Command): void {
  program
    .command("remove")
    .description("Remove one or more Mansafara packs and their managed files.")
    .argument("<pack...>", "Pack names to remove.")
    .option("--dry-run", "Preview removal without changing files.")
    .action(async (packNames: string[], options: RemoveOptions) => {
      const cwd = process.cwd();
      const plan = await createRemovePlan(packNames, cwd);

      logger.title("Mansafara remove");
      logger.item("Packs", plan.packs.join(", "));

      if (plan.filesToDelete.length > 0) {
        logger.info("Managed files to remove:");
        for (const file of plan.filesToDelete) {
          logger.list(`delete   ${file}`);
        }
      }

      if (options.dryRun) {
        printPreviews(plan.previews);
        logger.info("No files were changed (dry run).");
        return;
      }

      // Delete managed files
      for (const file of plan.filesToDelete) {
        const fullPath = resolve(cwd, file);
        if (await fs.pathExists(fullPath)) {
          await fs.remove(fullPath);
          logger.list(`deleted  ${file}`);
          await removeEmptyParentDirs(dirname(fullPath), [
            resolve(cwd, ".agents/skills"),
            resolve(cwd, ".opencode"),
            resolve(cwd, ".codex"),
            cwd
          ]);
        }
      }

      // Update config and lockfile
      const results = await writeActions(cwd, plan.actions);
      printPreviews(results);
    });
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}
