import { describe, expect, it } from "vitest";
import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createGlobalInitPlan, createInitWriteActions } from "../src/commands/init.js";
import { createNewProjectProfilePlan } from "../src/init/profiles.js";
import { writeActions, type WritePreview } from "../src/core/writer.js";

describe("init command", () => {
  it("previews shared, OpenCode, and Codex outputs", () => {
    const actions = createInitWriteActions({ scope: "project", target: "both" });
    const paths = actions.map((a) => a.path);

    expect(paths).toContain("AGENTS.md");
    expect(paths).toContain(".opencode/opencode.json");
    expect(paths.some((p) => p.startsWith(".opencode/agents/"))).toBe(true);
    expect(paths).toContain(".codex/config.toml");
    expect(paths).toContain(".codex/rules/default.rules");
  });

  it("excludes Codex files for OpenCode target", () => {
    const actions = createInitWriteActions({ scope: "project", target: "opencode" });
    const paths = actions.map((a) => a.path);

    expect(paths).toContain("AGENTS.md");
    expect(paths).toContain(".opencode/opencode.json");
    expect(paths.some((p) => p.startsWith(".codex/"))).toBe(false);
  });

  it("excludes OpenCode files for Codex target", () => {
    const actions = createInitWriteActions({ scope: "project", target: "codex" });
    const paths = actions.map((a) => a.path);

    expect(paths).toContain("AGENTS.md");
    expect(paths).toContain(".codex/config.toml");
    expect(paths).not.toContain(".opencode/opencode.json");
    expect(paths.some((p) => p.startsWith(".opencode/"))).toBe(false);
  });

  it("previews OpenCode global config without project files", async () => {
    const homeDir = await fs.mkdtemp(join(tmpdir(), "mansafara-home-"));

    try {
      const plan = await createGlobalInitPlan({ scope: "global", target: "opencode" }, homeDir);
      const paths = plan.previews.map((preview: WritePreview) => preview.path);

      expect(paths).toContain("~/.config/opencode/opencode.json");
      expect(paths).not.toContain("ai-stack.config.json");
      expect(paths).not.toContain("AGENTS.md");
      expect(paths.some((path) => path.startsWith("~/.codex/"))).toBe(false);
      expect(await fs.pathExists(join(homeDir, ".config", "opencode", "opencode.json"))).toBe(false);
    } finally {
      await fs.remove(homeDir);
    }
  });

  it("previews Codex global config and rules", async () => {
    const homeDir = await fs.mkdtemp(join(tmpdir(), "mansafara-home-"));

    try {
      const plan = await createGlobalInitPlan({ scope: "global", target: "codex" }, homeDir);
      const paths = plan.previews.map((preview: WritePreview) => preview.path);

      expect(paths).toContain("~/.codex/config.toml");
      expect(paths).toContain("~/.codex/rules/default.rules");
      expect(paths.some((path) => path.includes("ai-stack."))).toBe(false);
      expect(paths.some((path) => path.startsWith("~/.config/opencode/"))).toBe(false);
    } finally {
      await fs.remove(homeDir);
    }
  });

  it("previews new project minimal setup with config and shared target files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createNewProjectProfilePlan({ preset: "minimal" }, rootDir);
      const plannedFiles = plan.previews.map((preview: WritePreview) => preview.path);

      expect(plan.config.projectMode).toBe("new");
      expect(plannedFiles).toContain("ai-stack.config.json");
      expect(plannedFiles).toContain("ai-stack.lock.json");
      expect(plannedFiles).toContain("AGENTS.md");
      expect(plannedFiles).toContain(".opencode/opencode.json");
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
      const plan = await createNewProjectProfilePlan(
        { profile: "company-profile", preset: "recommended" },
        rootDir
      );

      expect(plan.profile).toBe("company-profile");
      expect(plan.config.profile).toBe("company-profile");
      expect(plan.packs).toEqual(["superpowers", "understand-anything"]);
      expect(plan.previews.map((preview: WritePreview) => preview.path)).toContain(".opencode/agents/brainstorm.md");
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("writes only safe project files for new project yes mode", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createNewProjectProfilePlan({ preset: "minimal" }, rootDir);
      const results = await writeActions(rootDir, plan.actions);
      const paths = results.map((result) => result.path);

      expect(paths).toContain("ai-stack.config.json");
      expect(paths).toContain("ai-stack.lock.json");
      expect(paths.every((path: string) => isAllowedNewProjectPath(path))).toBe(true);
      expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(true);
      expect(await fs.pathExists(join(rootDir, ".codex", "config.toml"))).toBe(true);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("keeps full preset safe without CodeGraph MCP config", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-init-"));

    try {
      const plan = await createNewProjectProfilePlan({ preset: "full" }, rootDir);
      const plannedFiles = plan.previews.map((preview: WritePreview) => preview.path);

      expect(plan.packs).toEqual(["hallmark", "taste-skill", "superpowers", "ecc", "understand-anything"]);
      expect(plan.packs).not.toContain("codegraph");
      expect(plannedFiles.some((path: string) => path.toLowerCase().includes("mcp"))).toBe(false);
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
    path.startsWith(".agents/skills/") ||
    path.startsWith(".opencode/") ||
    path.startsWith(".codex/")
  );
}
