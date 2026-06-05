import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createInitPlan, previewInitPlan } from "../src/commands/init.js";
import { applyOperationPlan } from "../src/core/operations.js";

describe("init v1", () => {
  it("previews target both with shared skills and mansa state files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-init-"));
    try {
      const previews = await previewInitPlan(rootDir, { target: "both" });
      const paths = previews.map((preview) => preview.path);

      expect(paths).toContain("mansa.config.json");
      expect(paths).toContain("mansa.lock.json");
      expect(paths).toContain("AGENTS.md");
      expect(paths).toContain("opencode.json");
      expect(paths).toContain(".codex/config.toml");
      expect(paths).toContain(".agents/skills/using-superpowers/SKILL.md");
      expect(paths).toContain(".agents/skills/hallmark/SKILL.md");
      expect(paths).not.toContain("ai-stack.config.json");
      expect(paths).not.toContain(".agents/skills/superpowers/SKILL.md");
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("writes mansa state files and no tool-local pack skill roots", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-init-"));
    try {
      const result = await applyOperationPlan(rootDir, createInitPlan({ target: "both" }));

      expect(result.written).toContain("mansa.config.json");
      expect(result.written).toContain("mansa.lock.json");
      expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".opencode", "skills"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".codex", "skills"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".agents", "skills", "using-superpowers", "SKILL.md"))).toBe(true);
      expect(await fs.pathExists(join(rootDir, ".agents", "skills", "hallmark", "SKILL.md"))).toBe(true);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("is idempotent on rerun", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-init-"));
    try {
      const plan = createInitPlan({ target: "codex" });
      await applyOperationPlan(rootDir, plan);
      const second = await applyOperationPlan(rootDir, plan);
      const agents = await fs.readFile(join(rootDir, "AGENTS.md"), "utf8");

      // Config is unchanged on rerun (skipped); only the lockfile rewrites due to timestamp.
      expect(second.written).toEqual(["mansa.lock.json"]);
      expect(agents.match(/mansafara:start project-base/g)?.length).toBe(1);
    } finally {
      await fs.remove(rootDir);
    }
  });
});

