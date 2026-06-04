import { describe, expect, it } from "vitest";
import { createProgram } from "../src/cli.js";

describe("cli", () => {
  it("registers available command groups", () => {
    const commands = createProgram()
      .commands.map((command) => command.name())
      .sort();

    expect(commands).toEqual(["add", "audit", "caveman", "docs", "doctor", "init", "remove", "rtk", "switch", "sync", "target"]);
  });
});
