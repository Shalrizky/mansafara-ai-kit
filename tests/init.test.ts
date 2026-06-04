import { describe, expect, it } from "vitest";
import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createInitDryRunPlan, createInitNewProjectPlan } from "../src/commands/init.js";
import { writeActions } from "../src/core/writer.js";

describe("createInitDryRunPlan", () => {
  it("previews shared, OpenCode, and Codex outputs without write mode", async () => {
    const plan = await createInitDryRunPlan({ dryRun: true, scope: "project", target: "both" });
    const plannedFiles = plan.previews.map((preview) => preview.path);

    expect(plan.mode).toBe("dry-run");
    expect(plannedFiles).toContain("AGENTS.md");
    expect(plannedFiles).toContain("opencode.jsonc");
    expect(plannedFiles).toContain(".opencode/agents/brainstorm.md");
    expect(plannedFiles).toContain(".codex/config.toml");
    expect(plannedFiles).toContain(".codex/rules/default.rules");
    expect(plan.safeguards.join(" ")).toContain("No files are written");
  });

  it("excludes Codex files for OpenCode target", async () => {
    const plan = await createInitDryRunPlan({ dryRun: true, scope: "project", target: "opencode" });
    const plannedFiles = plan.previews.map((preview) => preview.path);

    expect(plannedFiles).toContain("AGENTS.md");
    expect(plannedFiles).toContain("opencode.jsonc");
    expect(plannedFiles.some((path) => path.startsWith(".codex/"))).toBe(false);
  });

  it("excludes OpenCode files for Codex target", async () => {
    const plan = await createInitDryRunPlan({ dryRun: true, scope: "project", target: "codex" });
    const plannedFiles = plan.previews.map((preview) => preview.path);

    expect(plannedFiles).toContain("AGENTS.md");
    expect(plannedFiles).toContain(".codex/config.toml");
    expect(plannedFiles).not.toContain("opencode.jsonc");
    expect(plannedFiles.some((path) => path.startsWith(".opencode/"))).toBe(false);
  });

  it("previews new project minimal setup with config and shared target files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createInitNewProjectPlan({ new: true, dryRun: true, preset: "minimal" }, rootDir);
      const plannedFiles = plan.previews.map((preview) => preview.path);

      expect(plan.config.projectMode).toBe("new");
      expect(plannedFiles).toContain("ai-stack.config.json");
      expect(plannedFiles).toContain("ai-stack.lock.json");
      expect(plannedFiles).toContain("AGENTS.md");
      expect(plannedFiles).toContain("opencode.jsonc");
      expect(plannedFiles).toContain(".codex/config.toml");
      expect(plannedFiles).not.toContain(".opencode/agents/brainstorm.md");
      expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(false);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("stores new project profile metadata for recommended preset", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createInitNewProjectPlan(
        { new: true, dryRun: true, profile: "company-profile", preset: "recommended" },
        rootDir
      );

      expect(plan.profile).toBe("company-profile");
      expect(plan.config.profile).toBe("company-profile");
      expect(plan.packs).toEqual(["superpowers", "understand-anything"]);
      expect(plan.previews.map((preview) => preview.path)).toContain(".opencode/agents/brainstorm.md");
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("writes only safe project files for new project yes mode", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createInitNewProjectPlan({ new: true, yes: true, preset: "minimal" }, rootDir);
      const results = await writeActions(rootDir, plan.actions);
      const paths = results.map((result) => result.path);

      expect(paths).toContain("ai-stack.config.json");
      expect(paths).toContain("ai-stack.lock.json");
      expect(paths.every((path) => isAllowedNewProjectPath(path))).toBe(true);
      expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(true);
      expect(await fs.pathExists(join(rootDir, ".codex", "config.toml"))).toBe(true);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("keeps full preset safe without CodeGraph MCP config", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createInitNewProjectPlan({ new: true, dryRun: true, preset: "full" }, rootDir);
      const plannedFiles = plan.previews.map((preview) => preview.path);

      expect(plan.packs).toEqual(["hallmark", "taste-skill", "superpowers", "ecc", "understand-anything"]);
      expect(plan.packs).not.toContain("codegraph");
      expect(plannedFiles.some((path) => path.toLowerCase().includes("mcp"))).toBe(false);
    } finally {
      await fs.remove(rootDir);
    }
  });
});

function isAllowedNewProjectPath(path: string): boolean {
  return (
    path === "AGENTS.md" ||
    path === "ai-stack.config.json" ||
    path === "ai-stack.lock.json" ||
    path === "opencode.jsonc" ||
    path.startsWith(".agents/skills/") ||
    path.startsWith(".opencode/") ||
    path.startsWith(".codex/")
  );
}
