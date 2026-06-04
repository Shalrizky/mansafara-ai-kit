import { Command } from "commander";
import { readProjectConfig, removePackFromConfig, serializeConfig } from "../core/config.js";
import { readProjectLockfile, removePackManagedFiles, serializeLockfile } from "../core/lockfile.js";
import { resolvePack } from "../core/registry.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type RemoveOptions = {
  dryRun?: boolean;
};

export type RemovePlan = {
  packs: string[];
  actions: WriteAction[];
  previews: WritePreview[];
  removedFiles: false;
};

export async function createRemovePlan(packNames: string[], cwd = process.cwd()): Promise<RemovePlan> {
  const packs = packNames.map(resolvePack);
  const config = await readProjectConfig(cwd);
  const lockfile = await readProjectLockfile(cwd);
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
    removedFiles: false
  };
}

export function registerRemoveCommand(program: Command): void {
  program
    .command("remove")
    .description("Remove one or more Mansafara packs from project state.")
    .argument("<pack...>", "Pack names to remove.")
    .option("--dry-run", "Preview writes without changing files.")
    .action(async (packNames: string[], options: RemoveOptions) => {
      const plan = await createRemovePlan(packNames);

      logger.title("Mansafara remove");
      logger.item("Packs", plan.packs.join(", "));
      logger.info("Phase 5 removal updates config/lockfile only; managed files are not deleted yet.");

      if (options.dryRun) {
        printPreviews(plan.previews);
        return;
      }

      const results = await writeActions(process.cwd(), plan.actions);
      printPreviews(results);
    });
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}
