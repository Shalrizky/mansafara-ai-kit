import { describe, expect, it } from "vitest";
import { executeNativeCommand, type NativeCommandRunner } from "../src/core/native.js";
import type { Operation } from "../src/core/types.js";
import { applyOperationPlan } from "../src/core/operations.js";
import { createMansaConfig } from "../src/core/config.js";
import fs from "fs-extra";
import { tmpdir } from "node:os";
import { join } from "node:path";

const rtkInstall: Extract<Operation, { type: "nativeCommand" }> = {
  type: "nativeCommand",
  command: "cargo",
  args: ["install", "--git", "https://github.com/rtk-ai/rtk"],
  requiresApproval: true,
  description: "RTK install"
};

describe("native command executor", () => {
  it("skips RTK install when rtk gain already proves the right binary", async () => {
    const calls: string[] = [];
    const runner: NativeCommandRunner = async (command, args) => {
      calls.push([command, ...args].join(" "));
      return { exitCode: 0, output: "ok" };
    };

    const result = await executeNativeCommand("/tmp/project", rtkInstall, { verbose: false, force: false, runner });

    expect(result.summary).toContain("already installed");
    expect(calls).toEqual(["rtk --version", "rtk gain"]);
  });

  it("requires Cargo before RTK install when rtk is missing", async () => {
    const calls: string[] = [];
    const runner: NativeCommandRunner = async (command, args) => {
      calls.push([command, ...args].join(" "));
      if (command === "rtk") return { exitCode: 127, output: "not found" };
      if (command === "cargo") return { exitCode: 127, output: "not found" };
      return { exitCode: 0, output: "ok" };
    };

    await expect(executeNativeCommand("/tmp/project", rtkInstall, { verbose: false, force: false, runner }))
      .rejects.toThrow("RTK install requires Cargo");
    expect(calls).toEqual(["rtk --version", "rtk gain", "cargo --version"]);
  });

  it("refuses a wrong RTK binary unless force is enabled", async () => {
    const runner: NativeCommandRunner = async (command, args) => {
      if (command === "rtk" && args[0] === "--version") return { exitCode: 0, output: "rtk 1.0.0" };
      if (command === "rtk" && args[0] === "gain") return { exitCode: 1, output: "unknown command" };
      return { exitCode: 0, output: "ok" };
    };

    await expect(executeNativeCommand("/tmp/project", rtkInstall, { verbose: false, force: false, runner }))
      .rejects.toThrow("rtk gain");
  });

  it("does not run native commands unless apply enables installers", async () => {
    const rootDir = await fs.mkdtemp(join(tmpdir(), "mansa-native-"));
    const calls: string[] = [];
    try {
      await applyOperationPlan(rootDir, {
        config: createMansaConfig(),
        operations: [rtkInstall]
      }, {
        runner: async (command, args) => {
          calls.push([command, ...args].join(" "));
          return { exitCode: 0, output: "ok" };
        }
      });

      expect(calls).toEqual([]);
    } finally {
      await fs.remove(rootDir);
    }
  });

  it("treats Caveman exit code 1 as partial success when plugin installed", async () => {
    const cavemanInstall: Extract<Operation, { type: "nativeCommand" }> = {
      type: "nativeCommand",
      command: "npx",
      args: ["-y", "github:JuliusBrussee/caveman", "--", "--minimal", "--only", "opencode"],
      requiresApproval: true,
      description: "Caveman install"
    };

    const runner: NativeCommandRunner = async (command, args) => {
      if (command === "npx" && args.includes("--version")) return { exitCode: 0, output: "10.0.0" };
      if (args.some((a) => a.includes("caveman"))) {
        return {
          exitCode: 1,
          output: "installed: C:/Users/x/AppData/Roaming/opencode/plugins/caveman\nopencode install failed: ENOENT caveman-compress.md"
        };
      }
      return { exitCode: 0, output: "ok" };
    };

    const result = await executeNativeCommand("/tmp/project", cavemanInstall, { verbose: false, force: false, runner });
    expect(result.skipped).toBeFalsy();
    expect(result.summary).toContain("caveman");
  });
});
