import { access } from "node:fs/promises";
import { delimiter, join } from "node:path";
import fs from "fs-extra";
import { resolveInsideRoot } from "./paths.js";

/**
 * Environment scan — PRD §8.4.
 * Checks node, npm, npx, git, opencode, codex, cargo, rtk availability.
 * Checks both PATH binaries and known install locations.
 */
export type EnvScanResult = {
  node: string | null;
  npm: string | null;
  npx: string | null;
  git: string | null;
  opencode: string | null;
  codex: string | null;
  cargo: string | null;
  rtk: string | null;
};

export async function scanEnvironment(): Promise<EnvScanResult> {
  const home = process.env.USERPROFILE ?? process.env.HOME ?? "";
  const [node, npm, npx, git, opencode, codex, cargo, rtk] = await Promise.all([
    findExecutable("node"),
    findExecutable("npm"),
    findExecutable("npx"),
    findExecutable("git"),
    findExecutable("opencode").then((p) => p ?? checkPath(join(home, ".opencode", "bin", "opencode"))),
    findExecutable("codex").then((p) => p ?? checkPath(join(home, ".codex"))),
    findExecutable("cargo").then((p) => p ?? checkBin(home, ".cargo", "cargo")),
    findExecutable("rtk").then((p) => p ?? checkBin(home, ".cargo", "rtk"))
  ]);

  return { node, npm, npx, git, opencode, codex, cargo, rtk };
}

/**
 * Existing setup detection — PRD §8.5.
 * Checks for mansa state files, AGENTS.md, .opencode, .codex, .agents/skills.
 */
export type ExistingSetup = {
  hasConfig: boolean;
  hasLockfile: boolean;
  hasAgentsMd: boolean;
  hasAgentsSkills: boolean;
  hasOpenCode: boolean;
  hasCodex: boolean;
  hasOpenCodeJson: boolean;
};

export async function detectExistingSetup(rootDir: string): Promise<ExistingSetup> {
  const [hasConfig, hasLockfile, hasAgentsMd, hasAgentsSkills, hasOpenCode, hasCodex, hasOpenCodeJson] = await Promise.all([
    fs.pathExists(resolveInsideRoot(rootDir, "mansa.config.json")),
    fs.pathExists(resolveInsideRoot(rootDir, "mansa.lock.json")),
    fs.pathExists(resolveInsideRoot(rootDir, "AGENTS.md")),
    fs.pathExists(resolveInsideRoot(rootDir, ".agents/skills")),
    fs.pathExists(resolveInsideRoot(rootDir, ".opencode")),
    fs.pathExists(resolveInsideRoot(rootDir, ".codex")),
    fs.pathExists(resolveInsideRoot(rootDir, "opencode.json"))
  ]);

  return { hasConfig, hasLockfile, hasAgentsMd, hasAgentsSkills, hasOpenCode, hasCodex, hasOpenCodeJson };
}

async function findExecutable(command: string): Promise<string | null> {
  const envPath = process.env.PATH ?? "";
  const extensions = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  for (const entry of envPath.split(delimiter).filter(Boolean)) {
    for (const extension of extensions) {
      const candidate = join(entry, `${command}${extension}`);
      try {
        await access(candidate);
        return candidate;
      } catch {
        // keep looking
      }
    }
  }
  return null;
}

async function checkPath(path: string): Promise<string | null> {
  try {
    await access(path);
    return path;
  } catch {
    return null;
  }
}

/** Check `~/.cargo/bin/<name>` (with .exe suffix on Windows). */
async function checkBin(home: string, dotDir: string, name: string): Promise<string | null> {
  const extensions = process.platform === "win32" ? [".exe", ".cmd", ""] : [""];
  for (const ext of extensions) {
    const candidate = join(home, dotDir, "bin", `${name}${ext}`);
    try {
      await access(candidate);
      return candidate;
    } catch {
      // keep looking
    }
  }
  return null;
}
