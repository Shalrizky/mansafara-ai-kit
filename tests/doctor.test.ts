import { describe, expect, it } from "vitest";
import { runDoctor } from "../src/commands/doctor.js";

describe("runDoctor", () => {
  it("reports package readiness in this repository", () => {
    const result = runDoctor(process.cwd());

    expect(result.nodeVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(result.packageJsonFound).toBe(true);
  });
});
