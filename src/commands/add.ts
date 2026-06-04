import { Command, Option } from "commander";
import { addPackToConfig, readProjectConfig, serializeConfig, type PackConfig } from "../core/config.js";
import { readProjectLockfile, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { createPackSkillActions, resolvePack } from "../core/registry.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type AddOptions = {
  scope?: "global" | "project";
  mode?: string;
  as?: string;
  dryRun?: boolean;
};

export type AddPlan = {
  scope: "global" | "project";
  packs: string[];
  actions: WriteAction[];
  previews: WritePreview[];
  globalPreviewOnly: boolean;
};

export async function createAddPlan(packNames: string[], options: AddOptions = {}, cwd = process.cwd()): Promise<AddPlan> {
  const packs = packNames.map(resolvePack);
  const scope = options.scope ?? "project";

  if (scope === "global") {
    return {
      scope,
      packs: packs.map((pack) => pack.name),
      actions: [],
      previews: [],
      globalPreviewOnly: true
    };
  }

  const config = await readProjectConfig(cwd);
  const lockfile = await readProjectLockfile(cwd);
  const generatedActions = packs.flatMap(createPackSkillActions);
  const nextConfig = packs.reduce((current, pack) => {
    const packConfig: PackConfig = {
      enabled: true,
      scope,
      mode: options.mode ?? options.as ?? defaultPackMode(pack.type)
    };
    return addPackToConfig(current, pack.name, packConfig);
  }, config);
  const nextLockfile = generatedActions.reduce((current, action) => {
    const pack = findPackForAction(action.path, packs.map((pack) => pack.name));
    return upsertManagedFile(current, { path: action.path, pack, scope }, action.content);
  }, lockfile);
  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(nextConfig), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ];

  return {
    scope,
    packs: packs.map((pack) => pack.name),
    actions,
    previews: await previewWriteActions(cwd, actions),
    globalPreviewOnly: false
  };
}

export function registerAddCommand(program: Command): void {
  program
    .command("add")
    .description("Add one or more Mansafara packs.")
    .argument("<pack...>", "Pack names to add.")
    .addOption(new Option("--scope <scope>", "Pack scope.").choices(["project", "global"]).default("project"))
    .option("--mode <mode>", "Pack mode.")
    .option("--as <type>", "Pack representation type.")
    .option("--dry-run", "Preview writes without changing files.")
    .action(async (packNames: string[], options: AddOptions) => {
      const plan = await createAddPlan(packNames, options);

      logger.title("Mansafara add");
      logger.item("Scope", plan.scope);
      logger.item("Packs", plan.packs.join(", "));

      if (plan.globalPreviewOnly) {
        logger.info("Global pack setup is preview-only in Phase 5. No files were written.");
        return;
      }

      if (options.dryRun) {
        printPreviews(plan.previews);
        return;
      }

      const results = await writeActions(process.cwd(), plan.actions);
      printPreviews(results);
    });
}

function defaultPackMode(type: string): string {
  return type === "mcp-tool" ? "mcp" : "skill";
}

function findPackForAction(path: string, packNames: string[]): string {
  return packNames.find((pack) => path.includes(pack)) ?? packNames[0] ?? "unknown";
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}
