import { Command } from "commander";
import { detectProject, type ProjectAudit } from "../audit/detect-project.js";
import { recommendProject, type AuditRecommendation } from "../audit/recommend.js";
import { createHybridCompositionPlan, type HybridCompositionPlan } from "../compose/hybrid-composer.js";
import { readProjectConfig } from "../core/config.js";
import { writeActions } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type AuditOptions = {
  json?: boolean;
  apply?: boolean;
};

export type AuditPlan = {
  audit: ProjectAudit;
  recommendation: AuditRecommendation;
  composition?: HybridCompositionPlan;
};

export async function createAuditPlan(cwd = process.cwd(), options: Pick<AuditOptions, "apply"> = {}): Promise<AuditPlan> {
  const audit = await detectProject(cwd);
  const recommendation = recommendProject(audit);
  const config = await readProjectConfig(cwd);
  const composition = options.apply
    ? await createHybridCompositionPlan({
        audit,
        recommendation,
        config,
        cwd
      })
    : undefined;

  return {
    audit,
    recommendation,
    ...(composition ? { composition } : {})
  };
}

export function registerAuditCommand(program: Command): void {
  program
    .command("audit")
    .description("Audit the current project and recommend Mansafara setup.")
    .option("--json", "Print machine-readable audit output.")
    .option("--apply", "Apply the recommended setup.")
    .action(async (options: AuditOptions) => {
      const cwd = process.cwd();
      const plan = await createAuditPlan(cwd, options.apply ? { apply: true } : {});

      if (options.json) {
        console.log(JSON.stringify(plan, null, 2));
        return;
      }

      logger.title("Mansafara audit");
      logger.item("Package manager", plan.audit.packageManager);
      logger.item("Framework", plan.audit.framework);
      logger.item("TypeScript", String(plan.audit.language.typescript));
      logger.item("Database", plan.audit.database);
      logger.item("SEO", plan.audit.seo);
      logger.item("API routes", String(plan.audit.apiRoutes));

      logger.info("Recommendations:");
      for (const recommendation of plan.recommendation.recommendations) {
        if (recommendation.kind === "skip") continue;
        logger.list(`${recommendation.kind.padEnd(7)} ${recommendation.id} - ${recommendation.reason}`);
      }

      if (options.apply) {
        if (!plan.composition) {
          logger.info("No composed actions were created.");
          return;
        }

        if (plan.composition.policy.skipped.length > 0) {
          logger.info("Skipped recommendations:");
          for (const skipped of plan.composition.policy.skipped) {
            logger.list(`${skipped.id} - ${skipped.reason}`);
          }
        }

        if (plan.composition.policy.blockedRisky.length > 0) {
          logger.info("Blocked risky capabilities:");
          for (const blocked of plan.composition.policy.blockedRisky) {
            logger.list(`${blocked.id} - ${blocked.risk}`);
          }
        }

        // Actually write files
        logger.info("Applying setup:");
        const results = await writeActions(cwd, plan.composition.actions);
        for (const result of results) {
          logger.list(`${result.action.padEnd(9)} ${result.path}`);
        }
      }
    });
}
