import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createInitPlan } from "../src/commands/init.js";
import { removePacks } from "../src/commands/remove.js";
import { applyOperationPlan } from "../src/core/operations.js";

describe("remove v1", () => {
  it("removes only lockfile-owned pack files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-remove-"));
    try {
      await applyOperationPlan(rootDir, createInitPlan({ target: "codex" }));
      await fs.outputFile(join(rootDir, ".agents", "skills", "custom", "SKILL.md"), "---\nname: custom\ndescription: custom\n---\n", "utf8");

      await removePacks(rootDir, ["hallmark"]);
      const config = JSON.parse(await fs.readFile(join(rootDir, "mansa.config.json"), "utf8")) as { packs: string[] };

      expect(await fs.pathExists(join(rootDir, ".agents", "skills", "hallmark", "SKILL.md"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".agents", "skills", "custom", "SKILL.md"))).toBe(true);
      expect(config.packs).toEqual(["superpowers"]);
    } finally {
      await fs.remove(rootDir);
    }
  });
});
