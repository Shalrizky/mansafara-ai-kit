import { Command } from "commander";
import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import {
  addTargetsToConfig,
  readProjectConfig,
  removeTargetFromConfig,
  serializeConfig,
  type ActiveTarget,
  type TargetName
} from "../core/config.js";
import { readProjectLockfile, removePackManagedFiles, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type TargetOptions = {
  dryRun?: boolean;
};

export type TargetPlan = {
  target: ActiveTarget;
  actions: WriteAction[];
  previews: WritePreview[];
};

export async function createTargetAddPlan(target: ActiveTarget, cwd = process.cwd()): Promise<TargetPlan> {
  const config = addTargetsToConfig(await readProjectConfig(cwd), target);
  const lockfile = await readProjectLockfile(cwd);
  const adapterOptions: AdapterOptions = { scope: "project", target };
  const generatedActions = [
    ...createSharedActions(adapterOptions),
    ...(target === "opencode" || target === "both" ? createOpenCodeActions(adapterOptions) : []),
    ...(target === "codex" || target === "both" ? createCodexActions(adapterOptions) : [])
  ];
  const nextLockfile = generatedActions.reduce(
    (current, action) => upsertManagedFile(current, { path: action.path, pack: `target-${action.target}`, scope: "project" }, action.content),
    lockfile
  );
  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ];

  return { target, actions, previews: await previewWriteActions(cwd, actions) };
}

export async function createTargetRemovePlan(target: TargetName, cwd = process.cwd()): Promise<TargetPlan> {
  const config = removeTargetFromConfig(await readProjectConfig(cwd), target);
  const lockfile = removePackManagedFiles(await readProjectLockfile(cwd), `target-${target}`);
  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(lockfile), description: "Mansafara project lockfile" }
  ];

  return { target, actions, previews: await previewWriteActions(cwd, actions) };
}

export function registerTargetCommand(program: Command): void {
  const target = program.command("target").description("Manage Mansafara AI targets.");

  target
    .command("add")
    .argument("<target>", "Target to add: opencode, codex, or both.")
    .option("--dry-run", "Preview writes without changing files.")
    .action(async (targetValue: ActiveTarget, options: TargetOptions) => {
      const plan = await createTargetAddPlan(targetValue);
      await finishTargetPlan("Mansafara target add", plan, options);
    });

  target
    .command("remove")
    .argument("<target>", "Target to remove: opencode or codex.")
    .option("--dry-run", "Preview writes without changing files.")
    .action(async (targetValue: TargetName, options: TargetOptions) => {
      const plan = await createTargetRemovePlan(targetValue);
      logger.info("Phase 6 target remove updates config/lockfile only; target files are not deleted yet.");
      await finishTargetPlan("Mansafara target remove", plan, options);
    });
}

async function finishTargetPlan(title: string, plan: TargetPlan, options: TargetOptions): Promise<void> {
  logger.title(title);
  logger.item("Target", plan.target);

  if (options.dryRun) {
    printPreviews(plan.previews);
    return;
  }

  const results = await writeActions(process.cwd(), plan.actions);
  printPreviews(results);
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}
