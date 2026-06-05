import { Command } from "commander";
import { packIds } from "../packs/index.js";
import { logger } from "../utils/logger.js";
import { printJson } from "../core/cli-options.js";

export function createListResult() {
  return {
    targets: ["opencode", "codex", "both"],
    projectPacks: ["superpowers", "hallmark"],
    tokenReducers: ["rtk", "caveman"],
    scopes: ["project", "global", "both"],
    allPacks: [...packIds]
  };
}

export function registerListCommand(program: Command): void {
  program
    .command("list")
    .description("Show supported Mansafara v1 targets, packs, token reducers, and scopes.")
    .option("--json", "Print machine-readable output.")
    .action((options: { json?: boolean }) => {
      const result = createListResult();
      if (options.json) {
        printJson(result);
        return;
      }

      logger.title("Mansafara list");
      logger.item("Targets", result.targets.join(", "));
      logger.item("Project packs", result.projectPacks.join(", "));
      logger.item("Token reducers", result.tokenReducers.join(", "));
      logger.item("Scopes", result.scopes.join(", "));
    });
}

