import { Command } from "commander";
import { logger } from "../utils/logger.js";

export type DocsUpdateOptions = {
  dryRun?: boolean;
  dry?: boolean;
};

export type DocsUpdatePlan = {
  command: "docs update";
  previewOnly: true;
  actions: string[];
};

export type DocsCheckPlan = {
  command: "docs check";
  previewOnly: true;
  requiredPages: string[];
  requiredCommands: string[];
  requiredPacks: string[];
};

export function createDocsUpdatePlan(): DocsUpdatePlan {
  return {
    command: "docs update",
    previewOnly: true,
    actions: [
      "Inspect README, AGENTS.md, command help, and generated setup docs.",
      "Compare documented commands against the implemented CLI surface.",
      "Prepare docs updates without rewriting files automatically in Phase 10."
    ]
  };
}

export function createDocsCheckPlan(): DocsCheckPlan {
  return {
    command: "docs check",
    previewOnly: true,
    requiredPages: [
      "docs/index.md",
      "docs/user/getting-started.md",
      "docs/user/install-and-first-choice.md",
      "docs/user/flags.md",
      "docs/user/commands.md",
      "docs/user/commands/doctor.md",
      "docs/user/commands/init.md",
      "docs/user/commands/audit.md",
      "docs/user/commands/add.md",
      "docs/user/commands/remove.md",
      "docs/user/commands/target.md",
      "docs/user/commands/switch.md",
      "docs/user/commands/rtk.md",
      "docs/user/commands/caveman.md",
      "docs/user/commands/docs.md",
      "docs/user/commands/sync.md",
      "docs/user/packs.md",
      "docs/user/packs/rtk.md",
      "docs/user/packs/caveman.md",
      "docs/user/packs/hallmark.md",
      "docs/user/packs/taste-skill.md",
      "docs/user/packs/superpowers.md",
      "docs/user/packs/ecc.md",
      "docs/user/packs/codegraph.md",
      "docs/user/packs/understand-anything.md",
      "docs/user/new-project.md",
      "docs/user/existing-project.md",
      "docs/user/opencode.md",
      "docs/user/codex.md",
      "docs/user/troubleshooting.md",
      "docs/developer/getting-started.md",
      "docs/developer/architecture.md",
      "docs/developer/project-structure.md",
      "docs/developer/adding-packs.md",
      "docs/developer/adding-commands.md",
      "docs/developer/testing.md",
      "docs/developer/docs-maintenance.md"
    ],
    requiredCommands: ["doctor", "init", "audit", "add", "remove", "target", "switch", "rtk", "caveman", "docs", "sync"],
    requiredPacks: ["rtk", "caveman", "hallmark", "taste-skill", "superpowers", "ecc", "codegraph", "understand-anything"]
  };
}

export function registerDocsCommand(program: Command): void {
  const docs = program.command("docs").description("Preview Mansafara documentation maintenance.");

  docs
    .command("update")
    .description("Preview documentation updates.")
    .option("--dry-run", "Preview documentation updates without writing files.")
    .option("--dry", "Alias for --dry-run.")
    .action((options: DocsUpdateOptions) => {
      if (!isDry(options)) {
        logger.error("Docs update writes are not automatic in Phase 10. Run `mansafara docs update --dry` for now.");
        process.exitCode = 1;
        return;
      }

      const plan = createDocsUpdatePlan();

      logger.title("Mansafara docs update dry run");
      for (const action of plan.actions) {
        logger.list(action);
      }
      logger.info("No documentation files were written.");
    });

  docs
    .command("check")
    .description("Preview documentation coverage checks.")
    .option("--dry-run", "Preview documentation checks without writing files.")
    .option("--dry", "Alias for --dry-run.")
    .action((options: DocsUpdateOptions) => {
      if (!isDry(options)) {
        logger.error("Docs check is preview-only. Run `mansafara docs check --dry`.");
        process.exitCode = 1;
        return;
      }

      const plan = createDocsCheckPlan();

      logger.title("Mansafara docs check dry run");
      logger.item("Required pages", String(plan.requiredPages.length));
      logger.item("Required commands", plan.requiredCommands.join(", "));
      logger.item("Required packs", plan.requiredPacks.join(", "));
      logger.info("No documentation files were written.");
    });
}

function isDry(options: DocsUpdateOptions): boolean {
  return options.dryRun === true || options.dry === true;
}
