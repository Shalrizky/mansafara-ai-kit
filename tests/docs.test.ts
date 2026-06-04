import fs from "fs-extra";
import { describe, expect, it, vi } from "vitest";
import { createProgram } from "../src/cli.js";
import { createDocsCheckPlan, createDocsUpdatePlan } from "../src/commands/docs.js";
import { createSyncPlan } from "../src/commands/sync.js";
import { packRegistry } from "../src/core/registry.js";

const requiredUserPages = [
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

describe("phase 10 docs site", () => {
  it("has required VitePress files and user/developer pages", async () => {
    const requiredPages = ["docs/index.md", "docs/.vitepress/config.ts", "docs/.vitepress/theme/custom.css", ...requiredUserPages, ...requiredDeveloperPages];

    for (const page of requiredPages) {
      expect(await fs.pathExists(page), page).toBe(true);
    }
  });

  it("documents all registered command groups", async () => {
    const commandDocs = await fs.readFile("docs/user/commands.md", "utf8");
    const commands = createProgram().commands.map((command) => command.name());

    for (const command of commands) {
      expect(commandDocs).toContain(command);
    }

    expect(commandDocs).toContain("If `mansafara` is not available");
  });

  it("documents all planned packs", async () => {
    const packDocs = (await fs.readFile("docs/user/packs.md", "utf8")).toLowerCase();

    for (const pack of Object.keys(packRegistry)) {
      expect(packDocs).toContain(pack);
    }

    expect(packDocs).toContain("current generated skill list");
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

  it("links user tool guides to upstream OpenCode and Codex docs", async () => {
    const opencodeDocs = await fs.readFile("docs/user/opencode.md", "utf8");
    const codexDocs = await fs.readFile("docs/user/codex.md", "utf8");

    expect(opencodeDocs).toContain("https://opencode.ai/docs/plugins/");
    expect(opencodeDocs).toContain("https://opencode.ai/docs/commands/");
    expect(codexDocs).toContain("https://github.com/openai/codex");
    expect(codexDocs).toContain("https://help.openai.com/en/articles/11096431");
  });

  it("explains first install and setup choices", async () => {
    const firstChoiceDocs = await fs.readFile("docs/user/install-and-first-choice.md", "utf8");

    expect(firstChoiceDocs).toContain("Package user");
    expect(firstChoiceDocs).toContain("Package developer");
    expect(firstChoiceDocs).toContain("Why `mansafara` Might Not Work Yet");
    expect(firstChoiceDocs).toContain("The Choice Scheme");
    expect(firstChoiceDocs).toContain("pnpm init mansa");
  });

  it("keeps docs update/check and sync preview-only", () => {
    expect(createDocsUpdatePlan().previewOnly).toBe(true);
    expect(createDocsCheckPlan().previewOnly).toBe(true);
    expect(createSyncPlan().previewOnly).toBe(true);
  });

  it("accepts --dry aliases for docs and sync commands", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await createProgram().parseAsync(["node", "mansafara", "docs", "update", "--dry"]);
      await createProgram().parseAsync(["node", "mansafara", "docs", "check", "--dry"]);
      await createProgram().parseAsync(["node", "mansafara", "sync", "--dry"]);
    } finally {
      info.mockRestore();
      log.mockRestore();
    }
  });
});
