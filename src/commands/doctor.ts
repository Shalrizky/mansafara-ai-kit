import { Command } from "commander";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { logger } from "../utils/logger.js";

export type DoctorResult = {
  nodeVersion: string;
  cwd: string;
  packageJsonFound: boolean;
  configFound: boolean;
  lockfileFound: boolean;
};

export function runDoctor(cwd = process.cwd()): DoctorResult {
  return {
    nodeVersion: process.versions.node,
    cwd,
    packageJsonFound: existsSync(join(cwd, "package.json")),
    configFound: existsSync(join(cwd, "ai-stack.config.json")),
    lockfileFound: existsSync(join(cwd, "ai-stack.lock.json"))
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
      logger.check(result.configFound, "ai-stack.config.json");
      logger.check(result.lockfileFound, "ai-stack.lock.json");

      if (!result.packageJsonFound) {
        process.exitCode = 1;
      }
    });
}
