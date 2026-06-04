import { Command } from "commander";
import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import { readProjectConfig } from "../core/config.js";
import { createPackSkillActions, resolvePack } from "../core/registry.js";
import { readProjectLockfile, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { previewWriteActions, writeActions, type WriteAction } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type SyncOptions = {
  dryRun?: boolean;
  dry?: boolean;
  target?: "opencode" | "codex";
};

export async function createSyncActions(cwd = process.cwd(), filterTarget?: string): Promise<WriteAction[]> {
  const config = await readProjectConfig(cwd);
  const adapterOptions: AdapterOptions = { scope: config.scope, target: config.activeTarget };
  
  let generatedActions: WriteAction[] = [
    ...createSharedActions(adapterOptions),
    ...(config.activeTarget === "opencode" || config.activeTarget === "both" ? createOpenCodeActions(adapterOptions) : []),
    ...(config.activeTarget === "codex" || config.activeTarget === "both" ? createCodexActions(adapterOptions) : [])
  ];

  // Add pack skill actions
  for (const [packName, packConfig] of Object.entries(config.packs)) {
    if (packConfig.enabled) {
      generatedActions.push(...createPackSkillActions(resolvePack(packName)));
    }
  }

  // Filter by target if specified
  if (filterTarget === "opencode") {
    generatedActions = generatedActions.filter((a) => !("target" in a) || (a as any).target !== "codex");
  } else if (filterTarget === "codex") {
    generatedActions = generatedActions.filter((a) => !("target" in a) || (a as any).target !== "opencode");
  }

  // Build lockfile
  const lockfile = await readProjectLockfile(cwd);
  const nextLockfile = generatedActions.reduce(
    (current, action) =>
      upsertManagedFile(current, { path: action.path, pack: inferPackForAction(action.path), scope: "project" }, action.content),
    lockfile
  );

  return [
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ];
}

export function registerSyncCommand(program: Command): void {
  program
    .command("sync")
    .description("Re-generate Mansafara managed files from current config.")
    .option("--dry-run", "Preview sync without writing files.")
    .option("--dry", "Alias for --dry-run.")
    .option("--target <target>", "Sync only a specific target.")
    .action(async (options: SyncOptions) => {
      const cwd = process.cwd();
      const actions = await createSyncActions(cwd, options.target);

      logger.title("Mansafara sync");

      if (options.dryRun || options.dry) {
        const previews = await previewWriteActions(cwd, actions);
        for (const preview of previews) {
          logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
        }
        logger.info("No files were changed (dry run).");
        return;
      }

      const results = await writeActions(cwd, actions);
      for (const result of results) {
        logger.list(`${result.action.padEnd(9)} ${result.path}`);
      }
    });
}

function inferPackForAction(path: string): string {
  if (path.startsWith(".opencode/") || path === "opencode.jsonc") return "target-opencode";
  if (path.startsWith(".codex/")) return "target-codex";
  if (path.startsWith(".agents/skills/")) {
    const [, , skillName] = path.split("/");
    return `skill-${skillName}`;
  }
  if (path === "AGENTS.md") return "target-shared";
  return "sync";
}
