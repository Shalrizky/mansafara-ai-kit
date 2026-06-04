import { Command, Option } from "commander";
import { createRtkDisablePlan, createRtkEnablePlan, detectRtkBinary, type RtkTarget } from "../packs/rtk.js";
import { logger } from "../utils/logger.js";

export type RtkEnableOptions = {
  target?: RtkTarget;
  global?: boolean;
};

export type RtkDisableOptions = {
  target?: RtkTarget;
  global?: boolean;
};

export function registerRtkCommand(program: Command): void {
  const rtk = program.command("rtk").description("Inspect and plan RTK integration.");

  rtk
    .command("status")
    .description("Check native RTK availability.")
    .action(async () => {
      const status = await detectRtkBinary();

      logger.title("RTK status");
      logger.item("Binary", status.binary);
      logger.check(status.available, "rtk on PATH");
      logger.item("Native auto-rewrite verified", String(status.nativeAutoRewriteVerified));
      logger.info(status.fallbackInstruction);
    });

  rtk
    .command("enable")
    .description("Preview native-first RTK enablement.")
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]).default("both"))
    .option("--global", "Use global RTK scope.")
    .action((options: RtkEnableOptions) => {
      const plan = createRtkEnablePlan(options.target ?? "both");

      logger.title("RTK enable plan");
      logger.item("Scope", plan.scope);
      logger.item("Target", plan.target);
      for (const action of plan.nativeFirstActions) {
        logger.list(action);
      }
      logger.info("No installer, native init, hook, plugin, or network action was executed.");
      logger.info(plan.fallbackInstruction);
    });

  rtk
    .command("disable")
    .description("Preview RTK disablement.")
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]).default("both"))
    .option("--global", "Use global RTK scope.")
    .action((options: RtkDisableOptions) => {
      const plan = createRtkDisablePlan(options.target ?? "both");

      logger.title("RTK disable plan");
      logger.item("Target", plan.target);
      logger.info(plan.message);
    });
}
