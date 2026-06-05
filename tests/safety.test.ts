import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createInitPlan, previewInitPlan } from "../src/commands/init.js";
import { applyOperationPlan } from "../src/core/operations.js";
import { resolveInsideRoot } from "../src/core/paths.js";
import type { OperationPlan } from "../src/core/types.js";

describe("v1 safety", () => {
  it("dry-run preview writes nothing", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-safe-"));
    try {
      await previewInitPlan(rootDir, { target: "opencode" });

      expect(await fs.pathExists(join(rootDir, "mansa.config.json"))).toBe(false);
      expect(await fs.pathExists(join(rootDir, ".agents"))).toBe(false);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("merges existing opencode.json instead of blocking", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-safe-"));
    try {
      await fs.writeFile(join(rootDir, "opencode.json"), '{\n  "theme": "dark"\n}\n', "utf8");

      await applyOperationPlan(rootDir, createInitPlan({ target: "opencode", packs: [] }));
      const merged = JSON.parse(await fs.readFile(join(rootDir, "opencode.json"), "utf8")) as Record<string, unknown>;

      expect(merged.theme).toBe("dark");
      expect(Array.isArray(merged.plugin)).toBe(true);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("blocks unmanaged conflicts for non-merge files", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-safe-"));
    try {
      await fs.outputFile(join(rootDir, ".codex", "config.toml"), "# user content\n", "utf8");

      await expect(applyOperationPlan(rootDir, createInitPlan({ target: "codex", packs: [] }))).rejects.toThrow("Unmanaged conflict: .codex/config.toml");
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("refuses path traversal", () => {
    expect(() => resolveInsideRoot("C:/tmp/example", "../escape")).toThrow("path traversal");
  });

  it("rolls back files after a transactional failure", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-safe-"));
    try {
      await fs.writeFile(join(rootDir, "locked.txt"), "changed\n", "utf8");
      const plan: OperationPlan = {
        config: createInitPlan().config,
        operations: [
          {
            type: "writeFile",
            path: "first.txt",
            content: "first\n",
            owner: { kind: "state" },
            managed: "file",
            description: "First transactional write"
          },
          {
            type: "deleteFile",
            path: "locked.txt",
            expectedSha256: "not-the-real-checksum",
            description: "Force checksum failure"
          }
        ]
      };

      await expect(applyOperationPlan(rootDir, plan)).rejects.toThrow("Refusing to delete changed managed file");
      expect(await fs.pathExists(join(rootDir, "first.txt"))).toBe(false);
      expect(await fs.readFile(join(rootDir, "locked.txt"), "utf8")).toBe("changed\n");
    } finally {
      await fs.remove(rootDir);
    }
  });
});
