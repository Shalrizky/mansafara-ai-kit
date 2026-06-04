import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { detectProject } from "../src/audit/detect-project.js";
import { recommendProject } from "../src/audit/recommend.js";
import { createHybridCompositionPlan } from "../src/compose/hybrid-composer.js";
import { addPackToConfig, createDefaultConfig, serializeConfig } from "../src/core/config.js";

let rootDir: string;

beforeEach(async () => {
  rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-composer-"));
});

afterEach(async () => {
  await fs.remove(rootDir);
});

describe("hybrid composer", () => {
  it("composes Vite React capabilities and target previews", async () => {
    const plan = await composeFixture("tests/fixtures/vite-react");

    expect(plan.policy.skills).toContain("frontend-ui");
    expect(plan.policy.commands).toContain("typecheck");
    expect(plan.policy.agents).toContain("designer");
    expect(plan.previews.map((preview) => preview.path)).toContain(".opencode/opencode.json");
    expect(plan.previews.map((preview) => preview.path)).toContain(".codex/config.toml");
  });

  it("composes Next Prisma API skills", async () => {
    const plan = await composeFixture("tests/fixtures/next-prisma");

    expect(plan.policy.skills).toContain("db-migration");
    expect(plan.policy.skills).toContain("api-contract");
  });

  it("composes SEO skill for React Helmet", async () => {
    const plan = await composeFixture("tests/fixtures/react-helmet-marketing");

    expect(plan.policy.skills).toContain("seo-metadata");
  });

  it("composes shadcn and Radix UI skill", async () => {
    const plan = await composeFixture("tests/fixtures/shadcn-radix");

    expect(plan.policy.skills).toContain("shadcn-radix-ui");
  });

  it("preserves generic project skips and baseline skill", async () => {
    const plan = await composeFixture("tests/fixtures/generic-empty");

    expect(plan.policy.skills).toContain("code-review");
    expect(plan.policy.skipped.map((skip) => skip.id)).toContain("db-migration");
    expect(plan.policy.skipped.map((skip) => skip.id)).toContain("api-contract");
  });

  it("includes installed project packs once", async () => {
    const config = addPackToConfig(
      addPackToConfig(createDefaultConfig(), "hallmark", { enabled: true, scope: "project", mode: "skill" }),
      "taste-skill",
      { enabled: true, scope: "project", mode: "skill" }
    );
    await fs.writeFile(join(rootDir, "ai-stack.config.json"), serializeConfig(config), "utf8");
    const audit = await detectProject("tests/fixtures/vite-react");
    const plan = await createHybridCompositionPlan({
      audit,
      recommendation: recommendProject(audit),
      config,
      cwd: rootDir
    });
    const paths = plan.actions.map((action) => action.path);

    expect(paths.filter((path) => path === ".agents/skills/hallmark/SKILL.md")).toHaveLength(1);
    expect(paths.filter((path) => path === ".agents/skills/taste-skill/SKILL.md")).toHaveLength(1);
    expect(plan.policy.skills).toContain("ui-quality");
    expect(plan.policy.skills).toContain("taste");
  });
});

async function composeFixture(fixture: string) {
  const audit = await detectProject(fixture);
  const config = createDefaultConfig();

  return createHybridCompositionPlan({
    audit,
    recommendation: recommendProject(audit),
    config,
    cwd: rootDir
  });
}
