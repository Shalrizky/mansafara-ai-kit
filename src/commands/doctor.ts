import { Command } from "commander";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { logger } from "../utils/logger.js";

export type DoctorResult = {
  nodeVersion: string;
  cwd: string;
  packageJsonFound: boolean;
  planFound: boolean;
};

export function runDoctor(cwd = process.cwd()): DoctorResult {
  return {
    nodeVersion: process.versions.node,
    cwd,
    packageJsonFound: existsSync(join(cwd, "package.json")),
    planFound: existsSync(join(cwd, "dev-plan", "PLAN-mansafara-final.md"))
  };
}

export function registerDoctorCommand(program: Command): void {
  program
    .command("doctor")
    .description("Check Mansafara AI Kit project readiness.")
    .action(() => {
      const result = runDoctor();

      logger.title("Mansafara doctor");
      logger.item("Node.js", result.nodeVersion);
      logger.item("Working directory", result.cwd);
      logger.check(result.packageJsonFound, "package.json");
      logger.check(result.planFound, "dev-plan/PLAN-mansafara-final.md");

      if (!result.packageJsonFound || !result.planFound) {
        process.exitCode = 1;
      }
    });
}
