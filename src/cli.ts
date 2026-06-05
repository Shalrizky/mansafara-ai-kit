#!/usr/bin/env node
import { Command } from "commander";
import { pathToFileURL } from "node:url";
import { registerAddCommand } from "./commands/add.js";
import { registerCavemanCommand } from "./commands/caveman.js";
import { registerDoctorCommand } from "./commands/doctor.js";
import { registerInitCommand } from "./commands/init.js";
import { registerListCommand } from "./commands/list.js";
import { registerRemoveCommand } from "./commands/remove.js";
import { registerRtkCommand } from "./commands/rtk.js";
import { registerStatusCommand } from "./commands/status.js";

export function createProgram(): Command {
  const program = new Command();

  program
    .name("mansa")
    .description("Safe setup CLI for OpenCode, Codex, shared skills, RTK, Caveman, Superpowers, and Hallmark.")
    .version("1.0.0");

  registerInitCommand(program);
  registerAddCommand(program);
  registerRemoveCommand(program);
  registerDoctorCommand(program);
  registerStatusCommand(program);
  registerListCommand(program);
  registerRtkCommand(program);
  registerCavemanCommand(program);

  return program;
}

export async function main(argv = process.argv): Promise<void> {
  await createProgram().parseAsync(argv);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
