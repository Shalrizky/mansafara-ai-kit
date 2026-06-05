import { Command } from "commander";
import { detectRtk } from "../packs/rtk.js";
import { logger } from "../utils/logger.js";

export function registerRtkCommand(program: Command): void {
  const rtk = program.command("rtk").description("Inspect guarded RTK integration.");

  rtk
    .command("doctor")
    .description("Check RTK binary presence and required proof.")
    .action(async () => {
      const result = await detectRtk();
      logger.title("Mansafara RTK");
      for (const warning of result.warnings) logger.warn(`warning: ${warning}`);
      for (const error of result.errors) logger.error(`error: ${error}`);
      if (!result.ok) process.exitCode = 1;
    });

  rtk
    .command("proof")
    .description("Print RTK proof commands without running installers.")
    .action(() => {
      logger.title("RTK proof commands");
      logger.list("rtk --version");
      logger.list("rtk gain");
      logger.list("rtk init --show");
      logger.list("cargo install --git https://github.com/rtk-ai/rtk");
    });
}

