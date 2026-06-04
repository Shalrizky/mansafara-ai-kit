import fs from "fs-extra";
import { describe, expect, it } from "vitest";
import { createDocsCheckPlan, discoverDocs } from "../src/commands/docs.js";
import { createSyncActions } from "../src/commands/sync.js";
import { packRegistry } from "../src/core/registry.js";

const requiredUserPages = [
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
  "docs/user/troubleshooting.md"
];

const requiredDeveloperPages = [
  "docs/developer/getting-started.md",
  "docs/developer/architecture.md",
  "docs/developer/project-structure.md",
  "docs/developer/adding-packs.md",
  "docs/developer/adding-commands.md",
  "docs/developer/testing.md",
  "docs/developer/docs-maintenance.md"
];

describe("docs site", () => {
  it("has required VitePress files and user/developer pages", async () => {
    const requiredPages = ["docs/index.md", "docs/.vitepress/config.ts", "docs/.vitepress/theme/custom.css", ...requiredUserPages, ...requiredDeveloperPages];

    for (const page of requiredPages) {
      expect(await fs.pathExists(page), page).toBe(true);
    }
  });

  it("documents all planned packs", async () => {
    const packDocs = (await fs.readFile("docs/user/packs.md", "utf8")).toLowerCase();

    for (const pack of Object.keys(packRegistry)) {
      expect(packDocs).toContain(pack);
    }

    expect(packDocs).toContain("rtk-token-optimizer");
    expect(packDocs).toContain("caveman");
  });

  it("has separate command and pack pages in the sidebar docs", async () => {
    const config = await fs.readFile("docs/.vitepress/config.ts", "utf8");

    expect(config).toContain("/user/commands/doctor");
    expect(config).toContain("/user/commands/sync");
    expect(config).toContain("/user/packs/hallmark");
    expect(config).toContain("/user/packs/understand-anything");
    expect(config).toContain("/developer/getting-started");
  });
});

describe("docs check", () => {
  it("returns docs check coverage", async () => {
    const plan = await createDocsCheckPlan(process.cwd());

    expect(plan.requiredCommands).toContain("docs");
    expect(plan.requiredPacks).toContain("understand-anything");
  });
});

describe("sync", () => {
  it("creates sync actions from config", async () => {
    const actions = await createSyncActions(process.cwd());

    expect(actions.length).toBeGreaterThan(0);
    expect(actions.map((a) => a.path)).toContain("ai-stack.lock.json");
  });
});
