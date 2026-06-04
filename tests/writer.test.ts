import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { previewWriteActions, resolveInsideRoot, writeAction } from "../src/core/writer.js";

let rootDir: string;

beforeEach(async () => {
  rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-writer-"));
});

afterEach(async () => {
  await fs.remove(rootDir);
});

describe("writer", () => {
  it("previews writes without creating files", async () => {
    const previews = await previewWriteActions(rootDir, [{ path: "AGENTS.md", content: "hello\n" }]);

    expect(previews).toEqual([{ path: "AGENTS.md", action: "create" }]);
    expect(await fs.pathExists(join(rootDir, "AGENTS.md"))).toBe(false);
  });

  it("writes files safely and reports unchanged on the second write", async () => {
    const action = { path: ".agents/skills/demo/SKILL.md", content: "demo\n" };
    const first = await writeAction(rootDir, action);
    const second = await writeAction(rootDir, action);

    expect(first.written).toBe(true);
    expect(second.action).toBe("unchanged");
    expect(second.written).toBe(false);
    expect(await fs.readFile(join(rootDir, action.path), "utf8")).toBe("demo\n");
  });

  it("refuses traversal outside the root", () => {
    expect(() => resolveInsideRoot(rootDir, "../outside.md")).toThrow("outside project root");
  });
});
