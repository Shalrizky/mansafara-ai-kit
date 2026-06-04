import { describe, expect, it } from "vitest";
import { cavemanPack, createCavemanEnablePlan, getCavemanStatus } from "../src/packs/caveman.js";
import { codegraphPack } from "../src/packs/codegraph.js";
import { eccPack } from "../src/packs/ecc.js";
import { hallmarkPack } from "../src/packs/hallmark.js";
import { createRtkEnablePlan, detectRtkBinary, rtkPack } from "../src/packs/rtk.js";
import { superpowersPack } from "../src/packs/superpowers.js";
import { tasteSkillPack } from "../src/packs/taste-skill.js";
import { understandAnythingPack } from "../src/packs/understand-anything.js";

const plannedPackModules = [
  rtkPack,
  cavemanPack,
  hallmarkPack,
  tasteSkillPack,
  superpowersPack,
  eccPack,
  codegraphPack,
  understandAnythingPack
];

describe("planned pack modules", () => {
  it("exports metadata for every planned pack", () => {
    expect(plannedPackModules.map((pack) => pack.name).sort()).toEqual([
      "caveman",
      "codegraph",
      "ecc",
      "hallmark",
      "rtk",
      "superpowers",
      "taste-skill",
      "understand-anything"
    ]);

    for (const pack of plannedPackModules) {
      expect(pack.targets.length).toBeGreaterThan(0);
      expect(pack.capabilities.length).toBeGreaterThan(0);
    }
  });

  it("every pack has a source definition", () => {
    for (const pack of plannedPackModules) {
      expect(pack.source).toBeDefined();
      expect(["github", "binary", "mcp", "npm"]).toContain(pack.source.type);
    }
  });

  it("every pack has a real GitHub repo", () => {
    for (const pack of plannedPackModules) {
      expect(pack.source.repo).toBeTruthy();
      expect(pack.source.repo).toMatch(/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/);
    }
  });

  it("keeps CodeGraph represented without safe file generation assumptions", () => {
    expect(codegraphPack.type).toBe("mcp-tool");
    expect(codegraphPack.risk).toBe("network");
    expect(codegraphPack.source.type).toBe("mcp");
  });
});

describe("rtk pack", () => {
  it("represents global native-first RTK behavior", () => {
    expect(rtkPack.defaultScope).toBe("global");
    expect(rtkPack.type).toBe("native-integration");
    expect(rtkPack.risk).toBe("executable");
    expect(rtkPack.capabilities).toContain("native-command-rewrite");
    expect(rtkPack.source.type).toBe("binary");
  });

  it("has correct upstream source", () => {
    expect(rtkPack.source.repo).toBe("rtk-ai/rtk");
    expect(rtkPack.source.type).toBe("binary");
    expect(rtkPack.install.shared).toBeDefined();
    expect(rtkPack.install.shared!.length).toBeGreaterThan(0);
  });

  it("detects missing RTK without throwing", async () => {
    const status = await detectRtkBinary("");

    expect(status.available).toBe(false);
    expect(status.path).toBeNull();
    expect(status.nativeAutoRewriteVerified).toBe(false);
  });

  it("creates a native-first enable plan with fallback instructions", () => {
    const plan = createRtkEnablePlan("opencode");

    expect(plan.scope).toBe("global");
    expect(plan.target).toBe("opencode");
    expect(plan.nativeFirstActions.join(" ")).toContain("official RTK");
    expect(plan.fallbackInstruction).toContain("do not reimplement");
  });
});

describe("caveman pack", () => {
  it("represents global passive source-first behavior", () => {
    expect(cavemanPack.defaultScope).toBe("global");
    expect(cavemanPack.defaultMode).toBe("passive");
    expect(cavemanPack.type).toBe("native-source-skill");
    expect(cavemanPack.source.type).toBe("github");
  });

  it("has correct upstream source", () => {
    if (cavemanPack.source.type === "github") {
      expect(cavemanPack.source.repo).toBe("JuliusBrussee/caveman");
    }
  });

  it("reports global passive status by default", () => {
    const status = getCavemanStatus();

    expect(status.scope).toBe("global");
    expect(status.mode).toBe("passive");
    expect(status.generatedMarkerDetected).toBe(false);
  });

  it("creates an enable plan", () => {
    const plan = createCavemanEnablePlan("global");

    expect(plan.scope).toBe("global");
    expect(plan.mode).toBe("passive");
    expect(plan.sourceFirstActions.length).toBeGreaterThan(0);
  });
});
