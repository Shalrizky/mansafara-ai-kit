import { Command } from "commander";
import { logger } from "../utils/logger.js";

export function registerCavemanCommand(program: Command): void {
  const caveman = program.command("caveman").description("Inspect guarded Caveman integration.");

  caveman
    .command("proof")
    .description("Print Caveman proof commands without running installers.")
    .action(() => {
      logger.title("Caveman proof commands");
      logger.list("node bin/install.js --list");
      logger.list("npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode");
      logger.list("npx skills add JuliusBrussee/caveman -a codex");
      logger.list("npx skills remove caveman");
    });
}

