import { describe, expect, it } from "vitest";
import packageJson from "../package.json" with { type: "json" };
import { createProgram } from "../src/cli.js";
import { createListResult } from "../src/commands/list.js";
import { shouldSkipInstall } from "../src/core/cli-options.js";

describe("cli", () => {
  it("registers only Mansafara v1 commands", () => {
    const commands = createProgram().commands.map((command) => command.name()).sort();

    expect(createProgram().name()).toBe("mansa");
    expect(commands).toEqual(["add", "caveman", "doctor", "init", "list", "remove", "rtk", "status"]);
  });

  it("publishes mansa as the primary executable with mansafara alias", () => {
    expect(packageJson.bin).toMatchObject({
      mansa: "./dist/cli.js",
      mansafara: "./dist/cli.js"
    });
  });

  it("lists v1 targets, packs, token reducers, and scopes", () => {
    expect(createListResult()).toMatchObject({
      targets: ["opencode", "codex", "both"],
      projectPacks: ["superpowers", "hallmark"],
      tokenReducers: ["rtk", "caveman"],
      scopes: ["project", "global", "both"]
    });
  });

  it("treats Commander --no-install as install=false", () => {
    expect(shouldSkipInstall({ install: false })).toBe(true);
    expect(shouldSkipInstall({ noInstall: true })).toBe(true);
    expect(shouldSkipInstall({ install: true })).toBe(false);
  });
});
