import { Command } from "commander";
import fg from "fast-glob";
import { logger } from "../utils/logger.js";

export type DocsUpdateOptions = {
  dryRun?: boolean;
  dry?: boolean;
};

export type DocsCheckPlan = {
  command: "docs check";
  requiredPages: string[];
  requiredCommands: string[];
  requiredPacks: string[];
  foundPages: string[];
  missingPages: string[];
};

export async function discoverDocs(cwd: string): Promise<string[]> {
  const patterns = [
    "docs/**/*.md",
    "docs/**/*.mdx",
    "*.md",
    "*.mdx",
    "handbook/**/*.md",
    "guides/**/*.md"
  ];
  return fg(patterns, { cwd, dot: false, onlyFiles: true });
}

export async function createDocsCheckPlan(cwd: string): Promise<DocsCheckPlan> {
  const requiredPages = [
    "docs/index.md",
    "docs/user/getting-started.md",
    "docs/user/install-and-first-choice.md",
    "docs/user/install-routes.md",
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
  ];
  const requiredCommands = ["doctor", "init", "audit", "add", "remove", "target", "switch", "rtk", "caveman", "docs", "sync"];
  const requiredPacks = ["rtk", "caveman", "hallmark", "taste-skill", "superpowers", "ecc", "codegraph", "understand-anything"];

  const foundPages = await discoverDocs(cwd);
  const normalizedFound = new Set(foundPages.map((p) => p.replace(/\\/g, "/")));
  const missingPages = requiredPages.filter((page) => !normalizedFound.has(page));

  return {
    command: "docs check",
    requiredPages,
    requiredCommands,
    requiredPacks,
    foundPages,
    missingPages
  };
}

export function registerDocsCommand(program: Command): void {
  const docs = program.command("docs").description("Mansafara documentation maintenance.");

  docs
    .command("update")
    .description("Discover and report documentation that may need updates.")
    .option("--dry-run", "Alias for default behavior (report only).")
    .option("--dry", "Alias for --dry-run.")
    .action(async () => {
      const cwd = process.cwd();
      const found = await discoverDocs(cwd);

      logger.title("Mansafara docs update");
      logger.info("Discovered documentation files:");
      for (const file of found) {
        logger.list(file);
      }

      if (found.length === 0) {
        logger.info("No documentation files found. Run `mansafara init` to generate initial setup.");
      } else {
        logger.info(`Found ${found.length} documentation file(s). Review manually or use your AI agent to update them.`);
      }
    });

  docs
    .command("check")
    .description("Check documentation coverage.")
    .option("--dry-run", "Alias for default behavior (report only).")
    .option("--dry", "Alias for --dry-run.")
    .action(async () => {
      const cwd = process.cwd();
      const plan = await createDocsCheckPlan(cwd);

      logger.title("Mansafara docs check");
      logger.item("Required pages", String(plan.requiredPages.length));
      logger.item("Found pages", String(plan.foundPages.length));
      logger.item("Missing pages", String(plan.missingPages.length));
      logger.item("Required commands", plan.requiredCommands.join(", "));
      logger.item("Required packs", plan.requiredPacks.join(", "));

      if (plan.missingPages.length > 0) {
        logger.info("Missing documentation:");
        for (const page of plan.missingPages) {
          logger.list(page);
        }
      } else {
        logger.info("All required documentation pages exist.");
      }
    });
}
