import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createInitPlan } from "../src/commands/init.js";
import { runDoctor } from "../src/commands/doctor.js";
import { applyOperationPlan } from "../src/core/operations.js";

describe("doctor v1", () => {
  it("warns on unpinned source refs but passes valid setup", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-doctor-"));
    try {
      await applyOperationPlan(rootDir, createInitPlan());
      const result = await runDoctor(rootDir);

      expect(result.ok).toBe(true);
      expect(result.warnings.some((warning) => warning.includes("not pinned"))).toBe(true);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("fails forbidden nested Superpowers output", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-doctor-"));
    try {
      await applyOperationPlan(rootDir, createInitPlan());
      await fs.outputFile(join(rootDir, ".agents", "skills", "superpowers", "SKILL.md"), "bad\n", "utf8");
      const result = await runDoctor(rootDir);

      expect(result.ok).toBe(false);
      expect(result.errors).toContain("Forbidden v1 output exists: .agents/skills/superpowers/SKILL.md");
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("reports missing locked files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-doctor-"));
    try {
      await applyOperationPlan(rootDir, createInitPlan());
      await fs.remove(join(rootDir, ".agents", "skills", "using-superpowers", "SKILL.md"));
      const result = await runDoctor(rootDir);

      expect(result.ok).toBe(false);
      expect(result.errors).toContain("Locked file is missing: .agents/skills/using-superpowers/SKILL.md");
    } finally {
      await fs.remove(rootDir);
    }
  });
});
