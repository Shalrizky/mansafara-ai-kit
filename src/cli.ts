#!/usr/bin/env node
import { Command } from "commander";
import { pathToFileURL } from "node:url";
import { registerAddCommand } from "./commands/add.js";
import { registerAuditCommand } from "./commands/audit.js";
import { registerCavemanCommand } from "./commands/caveman.js";
import { registerDocsCommand } from "./commands/docs.js";
import { registerDoctorCommand } from "./commands/doctor.js";
import { registerInitCommand } from "./commands/init.js";
import { registerRemoveCommand } from "./commands/remove.js";
import { registerRtkCommand } from "./commands/rtk.js";
import { registerSwitchCommand } from "./commands/switch.js";
import { registerSyncCommand } from "./commands/sync.js";
import { registerTargetCommand } from "./commands/target.js";

export function createProgram(): Command {
  const program = new Command();

  program
    .name("mansafara")
    .description("AI stack package manager for OpenCode, Codex, RTK, Caveman, and reusable agent skills.")
    .version("0.1.0");

  registerDoctorCommand(program);
  registerInitCommand(program);
  registerRtkCommand(program);
  registerCavemanCommand(program);
  registerAddCommand(program);
  registerRemoveCommand(program);
  registerTargetCommand(program);
  registerSwitchCommand(program);
  registerAuditCommand(program);
  registerDocsCommand(program);
  registerSyncCommand(program);

  return program;
}

export async function main(argv = process.argv): Promise<void> {
  const program = createProgram();
  await program.parseAsync(argv);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  });
}
