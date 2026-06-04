import { describe, expect, it } from "vitest";
import { createPackSkillActions, packRegistry, resolvePack, type PackName } from "../src/core/registry.js";

const plannedPacks: PackName[] = [
  "rtk",
  "caveman",
  "hallmark",
  "taste-skill",
  "superpowers",
  "ecc",
  "codegraph",
  "understand-anything"
];

describe("registry", () => {
  it("resolves known packs", () => {
    for (const pack of plannedPacks) {
      expect(resolvePack(pack).name).toBe(pack);
    }

    expect(Object.keys(packRegistry).sort()).toEqual([...plannedPacks].sort());
  });

  it("rejects unknown packs", () => {
    expect(() => resolvePack("nope")).toThrow("Unknown pack");
  });

  it("generates safe skill actions for skill packs", () => {
    const actions = createPackSkillActions(resolvePack("hallmark"));

    expect(actions).toHaveLength(1);
    expect(actions[0]?.path).toBe(".agents/skills/hallmark/SKILL.md");
    expect(actions[0]?.content).toContain("Do not enable hooks");
  });

  it("generates safe skill actions for safe skill and audit packs", () => {
    for (const pack of ["hallmark", "taste-skill", "superpowers", "ecc", "understand-anything"] satisfies PackName[]) {
      const actions = createPackSkillActions(resolvePack(pack));

      expect(actions).toHaveLength(1);
      expect(actions[0]?.path).toBe(`.agents/skills/${pack}/SKILL.md`);
      expect(actions[0]?.content).toContain("Do not enable hooks");
    }
  });

  it("keeps CodeGraph metadata-only without MCP config writes", () => {
    const actions = createPackSkillActions(resolvePack("codegraph"));

    expect(actions).toHaveLength(0);
    expect(resolvePack("codegraph").type).toBe("mcp-tool");
    expect(resolvePack("codegraph").risk).toBe("network");
  });
});
