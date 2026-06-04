import { describe, expect, it } from "vitest";
import {
  addPackToConfig,
  addTargetsToConfig,
  createDefaultConfig,
  removePackFromConfig,
  removeTargetFromConfig,
  switchActiveTarget
} from "../src/core/config.js";

describe("config", () => {
  it("creates default project config", () => {
    const config = createDefaultConfig();

    expect(config.targets).toEqual(["opencode", "codex"]);
    expect(config.activeTarget).toBe("both");
  });

  it("adds and removes packs", () => {
    const withPack = addPackToConfig(createDefaultConfig(), "hallmark", {
      enabled: true,
      scope: "project",
      mode: "skill"
    });

    expect(withPack.packs.hallmark?.enabled).toBe(true);
    expect(removePackFromConfig(withPack, "hallmark").packs.hallmark).toBeUndefined();
  });

  it("updates targets and active target", () => {
    const opencodeOnly = removeTargetFromConfig(createDefaultConfig(), "codex");
    const both = addTargetsToConfig(opencodeOnly, "both");
    const switched = switchActiveTarget(both, "codex");

    expect(opencodeOnly.targets).toEqual(["opencode"]);
    expect(both.targets).toEqual(["opencode", "codex"]);
    expect(switched.activeTarget).toBe("codex");
  });
});
