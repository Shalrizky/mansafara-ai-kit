import { Command, Option } from "commander";
import {
  createCavemanDisablePlan,
  createCavemanEnablePlan,
  getCavemanStatus,
  type CavemanMode,
  type CavemanScope
} from "../packs/caveman.js";
import { logger } from "../utils/logger.js";

export type CavemanEnableOptions = {
  scope?: CavemanScope;
  mode?: CavemanMode;
};

export type CavemanDisableOptions = {
  scope?: CavemanScope;
};

export function registerCavemanCommand(program: Command): void {
  const caveman = program.command("caveman").description("Inspect and plan Caveman setup.");

  caveman
    .command("status")
    .description("Check Caveman default setup mode.")
    .action(() => {
      const status = getCavemanStatus();

      logger.title("Caveman status");
      logger.item("Scope", status.scope);
      logger.item("Mode", status.mode);
      logger.item("Source-first", String(status.sourceFirst));
      logger.check(status.generatedMarkerDetected, "generated marker detected");
      logger.info(status.message);
    });

  caveman
    .command("enable")
    .description("Preview source-first Caveman enablement.")
    .addOption(new Option("--scope <scope>", "Setup scope.").choices(["global", "project"]).default("global"))
    .addOption(new Option("--mode <mode>", "Caveman mode.").choices(["passive", "project-on", "default-on"]).default("passive"))
    .action((options: CavemanEnableOptions) => {
      const plan = createCavemanEnablePlan(options.scope ?? "global", options.mode ?? "passive");

      logger.title("Caveman enable plan");
      logger.item("Scope", plan.scope);
      logger.item("Mode", plan.mode);
      for (const action of plan.sourceFirstActions) {
        logger.list(action);
      }
      logger.info("No AGENTS.md patch, native install, hook, plugin, or network action was executed.");
    });

  caveman
    .command("disable")
    .description("Preview Caveman disablement.")
    .addOption(new Option("--scope <scope>", "Setup scope.").choices(["global", "project"]).default("global"))
    .action((options: CavemanDisableOptions) => {
      const plan = createCavemanDisablePlan(options.scope ?? "global");

      logger.title("Caveman disable plan");
      logger.item("Scope", plan.scope);
      logger.info(plan.message);
    });
}
