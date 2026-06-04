import { describe, expect, it } from "vitest";
import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { detectProject } from "../src/audit/detect-project.js";
import { recommendProject } from "../src/audit/recommend.js";
import { createAuditPlan } from "../src/commands/audit.js";

describe("audit detection", () => {
  it("detects Vite React TypeScript with pnpm", async () => {
    const audit = await detectProject("tests/fixtures/vite-react");
    const recommendationIds = recommendProject(audit).recommendations.map((recommendation) => recommendation.id);

    expect(audit.packageManager).toBe("pnpm");
    expect(audit.framework).toBe("vite");
    expect(audit.language.typescript).toBe(true);
    expect(audit.ui.react).toBe(true);
    expect(recommendationIds).toContain("frontend-ui");
    expect(recommendationIds).toContain("designer");
  });

  it("detects Next Prisma API project", async () => {
    const audit = await detectProject("tests/fixtures/next-prisma");
    const recommendationIds = recommendProject(audit).recommendations.map((recommendation) => recommendation.id);

    expect(audit.framework).toBe("next");
    expect(audit.database).toBe("prisma");
    expect(audit.apiRoutes).toBe(true);
    expect(recommendationIds).toContain("db-migration");
    expect(recommendationIds).toContain("api-contract");
  });

  it("detects backend API without Designer by default", async () => {
    const audit = await detectProject("tests/fixtures/node-api");
    const recommendations = recommendProject(audit).recommendations;

    expect(audit.framework).toBe("node");
    expect(audit.apiRoutes).toBe(true);
    expect(recommendations.find((recommendation) => recommendation.id === "designer")).toBeUndefined();
  });

  it("detects React Helmet marketing SEO", async () => {
    const audit = await detectProject("tests/fixtures/react-helmet-marketing");
    const recommendationIds = recommendProject(audit).recommendations.map((recommendation) => recommendation.id);

    expect(audit.seo).toBe("react-helmet");
    expect(recommendationIds).toContain("seo-metadata");
  });

  it("detects shadcn and Radix UI", async () => {
    const audit = await detectProject("tests/fixtures/shadcn-radix");
    const recommendationIds = recommendProject(audit).recommendations.map((recommendation) => recommendation.id);

    expect(audit.ui.shadcn).toBe(true);
    expect(audit.ui.radix).toBe(true);
    expect(recommendationIds).toContain("shadcn-radix-ui");
  });

  it("handles generic empty projects", async () => {
    const plan = await createAuditPlan("tests/fixtures/generic-empty");
    const recommendations = plan.recommendation.recommendations;

    expect(plan.audit.packageManager).toBe("unknown");
    expect(recommendations.map((recommendation) => recommendation.id)).toContain("code-review");
    expect(recommendations.find((recommendation) => recommendation.id === "db-migration")?.kind).toBe("skip");
  });

  it("includes composition for apply preview without writing files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-audit-"));

    try {
      const plan = await createAuditPlan(rootDir, { apply: true });

      expect(plan.composition).toBeDefined();
      expect(plan.composition?.previews.map((preview) => preview.path)).toContain("AGENTS.md");
      expect(await fs.pathExists(join(rootDir, ".agents"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".opencode"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".codex"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, "ai-stack.lock.json"))).toBe(false);
    } finally {
      await fs.remove(rootDir);
    }
  });
});
