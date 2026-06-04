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

  it("keeps CodeGraph represented without safe file generation assumptions", () => {
    expect(codegraphPack.type).toBe("mcp-tool");
    expect(codegraphPack.risk).toBe("network");
  });
});

describe("rtk pack", () => {
  it("represents global native-first RTK behavior", () => {
    expect(rtkPack.defaultScope).toBe("global");
    expect(rtkPack.type).toBe("native-integration");
    expect(rtkPack.risk).toBe("executable");
    expect(rtkPack.capabilities).toContain("native-command-rewrite");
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
    expect(plan.executed).toBe(false);
  });
});

describe("caveman pack", () => {
  it("represents global passive source-first behavior", () => {
    expect(cavemanPack.defaultScope).toBe("global");
    expect(cavemanPack.defaultMode).toBe("passive");
    expect(cavemanPack.type).toBe("native-source-skill");
  });

  it("reports global passive status by default", () => {
    const status = getCavemanStatus();

    expect(status.scope).toBe("global");
    expect(status.mode).toBe("passive");
    expect(status.generatedMarkerDetected).toBe(false);
  });

  it("creates an enable plan without patching files", () => {
    const plan = createCavemanEnablePlan("global");

    expect(plan.scope).toBe("global");
    expect(plan.mode).toBe("passive");
    expect(plan.patchedFiles).toBe(false);
    expect(plan.executed).toBe(false);
  });
});
