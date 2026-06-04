import { Command } from "commander";
import { readProjectConfig, serializeConfig, switchActiveTarget, type ActiveTarget } from "../core/config.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type SwitchOptions = {
  dryRun?: boolean;
};

export type SwitchPlan = {
  target: ActiveTarget;
  actions: WriteAction[];
  previews: WritePreview[];
};

export async function createSwitchPlan(target: ActiveTarget, cwd = process.cwd()): Promise<SwitchPlan> {
  const config = switchActiveTarget(await readProjectConfig(cwd), target);
  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara project config" }
  ];

  return {
    target,
    actions,
    previews: await previewWriteActions(cwd, actions)
  };
}

export function registerSwitchCommand(program: Command): void {
  program
    .command("switch")
    .description("Switch the active Mansafara target.")
    .argument("<target>", "Active target: opencode, codex, or both.")
    .option("--dry-run", "Preview writes without changing files.")
    .action(async (target: ActiveTarget, options: SwitchOptions) => {
      const plan = await createSwitchPlan(target);

      logger.title("Mansafara switch");
      logger.item("Active target", plan.target);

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
