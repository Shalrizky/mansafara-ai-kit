import { Command, Option } from "commander";
import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import { createNewProjectProfilePlan, type InitPreset, type NewProjectProfilePlan } from "../init/profiles.js";
import { previewWriteActions, writeActions, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type InitDryRunPlan = {
  phase: "Phase 3 adapter dry-run preview";
  mode: "dry-run";
  previews: WritePreview[];
  safeguards: string[];
};

export type InitOptions = {
  dryRun?: boolean;
  scope?: "global" | "project" | "both";
  target?: "opencode" | "codex" | "both";
  new?: boolean;
  profile?: string;
  preset?: InitPreset;
  yes?: boolean;
};

export function createInitWriteActions(options: InitOptions = {}) {
  const adapterOptions: AdapterOptions = {
    scope: options.scope ?? "both",
    target: options.target ?? "both"
  };
  const actions = [...createSharedActions(adapterOptions)];

  if (adapterOptions.target === "opencode" || adapterOptions.target === "both") {
    actions.push(...createOpenCodeActions(adapterOptions));
  }

  if (adapterOptions.target === "codex" || adapterOptions.target === "both") {
    actions.push(...createCodexActions(adapterOptions));
  }

  return actions;
}

export async function createInitDryRunPlan(options: InitOptions = {}, cwd = process.cwd()): Promise<InitDryRunPlan> {
  const previews = await previewWriteActions(cwd, createInitWriteActions(options));

  return {
    phase: "Phase 3 adapter dry-run preview",
    mode: "dry-run",
    previews,
    safeguards: [
      "No files are written by init in Phase 3 dry-run mode.",
      "Shared, OpenCode, and Codex adapters generate preview actions only.",
      "Hooks, plugins, RTK/Caveman installers, MCP config, audit engine, and pack management arrive in later phases."
    ]
  };
}

export async function createInitNewProjectPlan(options: InitOptions = {}, cwd = process.cwd()): Promise<NewProjectProfilePlan> {
  return createNewProjectProfilePlan(
    {
      scope: options.scope ?? "project",
      target: options.target ?? "both",
      ...(options.profile ? { profile: options.profile } : {}),
      ...(options.preset ? { preset: options.preset } : {})
    },
    cwd
  );
}

export function registerInitCommand(program: Command): void {
  program
    .command("init")
    .description("Preview or initialize Mansafara AI setup.")
    .option("--dry-run", "Preview generated setup without writing files.")
    .addOption(new Option("--scope <scope>", "Setup scope.").choices(["global", "project", "both"]).default("both"))
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]).default("both"))
    .option("--new", "Use new project mode.")
    .option("--profile <profile>", "Use a new-project profile.")
    .addOption(new Option("--preset <preset>", "Use an init preset.").choices(["minimal", "recommended", "full"]))
    .option("--yes", "Accept safe defaults.")
    .action(async (options: InitOptions) => {
      if (options.new) {
        const plan = await createInitNewProjectPlan(options);

        logger.title("Mansafara init new project");
        logger.item("Preset", plan.preset);
        logger.item("Profile", plan.profile ?? "none");

        if (options.dryRun) {
          printPreviews(plan.previews);
          logger.info("No files were written by init --new --dry-run.");
          return;
        }

        if (!options.yes) {
          logger.error("New project write mode requires `--yes`. Run `mansafara init --new --dry-run` to preview first.");
          process.exitCode = 1;
          return;
        }

        const results = await writeActions(process.cwd(), plan.actions);
        printPreviews(results);
        return;
      }

      if (!options.dryRun) {
        logger.error("Interactive init write mode is deferred. Use `mansafara init --dry-run` or `mansafara init --new --yes`.");
        process.exitCode = 1;
        return;
      }

      const plan = await createInitDryRunPlan(options);

      logger.title("Mansafara init dry run");
      logger.info(plan.phase);
      logger.info("Planned future generated files:");

      for (const preview of plan.previews) {
        logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
      }

      logger.info("Phase 3 safeguards:");
      for (const item of plan.safeguards) {
        logger.list(item);
      }
    });
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}
