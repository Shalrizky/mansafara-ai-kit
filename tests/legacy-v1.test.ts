import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { detectLegacyState } from "../src/core/config.js";
import { migrateLegacyState } from "../src/core/operations.js";

describe("legacy state", () => {
  it("detects and backs up legacy state without deleting it", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-legacy-"));
    try {
      await fs.writeFile(join(rootDir, "ai-stack.config.json"), "{}\n", "utf8");
      await fs.writeFile(join(rootDir, "ai-stack.lock.json"), "{}\n", "utf8");

      expect(await detectLegacyState(rootDir)).toEqual({ config: true, lock: true });
      await migrateLegacyState(rootDir);

      expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(true);
      expect(await fs.pathExists(join(rootDir, "ai-stack.lock.json"))).toBe(true);
      expect((await fs.readdir(join(rootDir, ".mansa", "backups"))).length).toBe(1);
    } finally {
      await fs.remove(rootDir);
    }
  });
});
