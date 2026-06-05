import fs from "fs-extra";
import { homedir } from "node:os";
import { join } from "node:path";
import { access } from "node:fs/promises";
import { resolveInsideRoot } from "./paths.js";
import type { NativeCommandRunner } from "./native.js";
import { execa } from "execa";

/**
 * RTK + Caveman detection helpers.
 * PLAN §7.4 (RTK global), §8.1-§8.4 (Caveman matrix).
 */

async function resolveCommand(command: string): Promise<string> {
  const home = homedir();
  const exts = process.platform === "win32" ? [".exe", ".cmd", ""] : [""];
  // Check ~/.cargo/bin for cargo/rtk
  if (command === "cargo" || command === "rtk") {
    for (const ext of exts) {
      const candidate = join(home, ".cargo", "bin", `${command}${ext}`);
      try { await access(candidate); return candidate; } catch { /* continue */ }
    }
  }
  return command;
}

async function probe(command: string, args: string[]): Promise<{ ok: boolean; output: string }> {
  try {
    const resolved = await resolveCommand(command);
    const result = await execa(resolved, args, { reject: false, all: true });
    return { ok: (result.exitCode ?? 1) === 0, output: result.all ?? "" };
  } catch (error) {
    return { ok: false, output: error instanceof Error ? error.message : String(error) };
  }
}

export type RtkDetection = {
  binaryFound: boolean;
  versionOk: boolean;
  gainOk: boolean;
  /** Wrong/broken binary: version works but gain fails. */
  wrongBinary: boolean;
  globalInstalled: boolean;
  cargoFound: boolean;
};

export async function detectRtkState(runner?: NativeCommandRunner): Promise<RtkDetection> {
  const run = runner
    ? (command: string, args: string[]) => runner(command, args, { cwd: process.cwd() })
    : (command: string, args: string[]) => probe(command, args).then((r) => ({ exitCode: r.ok ? 0 : 1, output: r.output }));

  const version = await run("rtk", ["--version"]);
  const versionOk = version.exitCode === 0;
  const gain = versionOk ? await run("rtk", ["gain"]) : { exitCode: 1, output: "" };
  const gainOk = gain.exitCode === 0;
  const cargo = await run("cargo", ["--version"]);

  const home = homedir();
  const globalInstalled = (await fs.pathExists(join(home, ".claude", "RTK.md")))
    || (await fs.pathExists(join(home, ".claude", "hooks", "rtk-rewrite.sh")));

  return {
    binaryFound: versionOk,
    versionOk,
    gainOk,
    wrongBinary: versionOk && !gainOk,
    globalInstalled,
    cargoFound: cargo.exitCode === 0
  };
}

export type CavemanScopeState = {
  openCodeGlobal: boolean;
  openCodeProject: boolean;
  codexGlobal: boolean;
  codexProject: boolean;
};

export async function detectCavemanState(rootDir: string): Promise<CavemanScopeState> {
  const home = homedir();

  // OpenCode global: ~/.config/opencode/ (XDG standard, also used on Windows)
  const openCodeConfigDir = join(home, ".config", "opencode");
  const openCodeGlobal = (await fs.pathExists(join(openCodeConfigDir, "plugins", "caveman")))
    || (await fs.pathExists(join(openCodeConfigDir, "skills", "caveman")));

  // OpenCode project
  const openCodeProject = (await pathInRoot(rootDir, ".opencode/plugins/caveman"))
    || (await pathInRoot(rootDir, ".agents/skills/caveman"));

  // Codex global: ~/.codex/skills/caveman
  const codexGlobal = (await fs.pathExists(join(home, ".codex", "skills", "caveman")))
    || (await fs.pathExists(join(home, ".agents", "skills", "caveman")));

  // Codex project
  const codexProject = (await pathInRoot(rootDir, ".codex/skills/caveman"))
    || (await pathInRoot(rootDir, ".agents/skills/caveman"));

  return { openCodeGlobal, openCodeProject, codexGlobal, codexProject };
}

async function pathInRoot(rootDir: string, relativePath: string): Promise<boolean> {
  try {
    return await fs.pathExists(resolveInsideRoot(rootDir, relativePath));
  } catch {
    return false;
  }
}
