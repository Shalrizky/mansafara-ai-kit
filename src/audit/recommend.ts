import type { ProjectAudit } from "./detect-project.js";

export type Recommendation = {
  id: string;
  kind: "skill" | "command" | "agent" | "rule" | "skip";
  reason: string;
};

export type AuditRecommendation = {
  recommendations: Recommendation[];
};

export function recommendProject(audit: ProjectAudit): AuditRecommendation {
  const recommendations: Recommendation[] = [
    {
      id: "code-review",
      kind: "skill",
      reason: "Baseline review workflow is useful for every project."
    }
  ];

  if (audit.language.typescript) {
    recommendations.push(
      { id: "typescript-quality", kind: "skill", reason: "TypeScript config or source files were detected." },
      { id: "typecheck", kind: "command", reason: "TypeScript projects should expose a typecheck workflow." },
      { id: "engineer", kind: "agent", reason: "Implementation work should route through the Engineer agent." }
    );
  }

  if (audit.packageManager === "pnpm") {
    recommendations.push({ id: "package-manager-pnpm", kind: "rule", reason: "pnpm lockfile was detected." });
  }

  if (audit.ui.react || audit.framework === "next" || audit.framework === "vite") {
    recommendations.push(
      { id: "frontend-ui", kind: "skill", reason: "Frontend framework or React dependencies were detected." },
      { id: "designer", kind: "agent", reason: "UI work should route through the Designer agent." }
    );
  }

  if (audit.ui.shadcn || audit.ui.radix) {
    recommendations.push({ id: "shadcn-radix-ui", kind: "skill", reason: "components.json or Radix dependencies were detected." });
  }

  if (audit.seo === "react-helmet" || audit.seo === "react-helmet-async") {
    recommendations.push({ id: "seo-metadata", kind: "skill", reason: `${audit.seo} was detected.` });
  }

  if (audit.database === "prisma" || audit.database === "drizzle") {
    recommendations.push({ id: "db-migration", kind: "skill", reason: `${audit.database} database tooling was detected.` });
  } else {
    recommendations.push({ id: "db-migration", kind: "skip", reason: "No database tooling was detected." });
  }

  if (audit.apiRoutes) {
    recommendations.push({ id: "api-contract", kind: "skill", reason: "API route files were detected." });
  } else {
    recommendations.push({ id: "api-contract", kind: "skip", reason: "No API routes were detected." });
  }

  return { recommendations };
}
