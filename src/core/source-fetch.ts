import fs from "fs-extra";
import { execa } from "execa";
import { dirname, join, relative, resolve, sep } from "node:path";
import { homedir } from "node:os";
import { resolveInsideRoot } from "./paths.js";

/**
 * Source fetcher: clones (sparse, depth=1) or refreshes a GitHub repo into a
 * project-local cache so packs can copy real upstream content instead of
 * generating placeholder text.
 *
 * Cache layout:
 *   <rootDir>/.mansa/sources/<repo-slug>/<ref>/
 *
 * Falls back to the user-level cache at ~/.mansa/sources/ if the project root
 * is not writable (e.g., dry-run discovery). Network failures throw a typed
 * error so callers can degrade gracefully.
 */

export type FetchSourceOptions = {
  repo: string; // e.g., "obra/superpowers"
  ref: string; // branch, tag, or commit
  /** Optional sub-path inside the repo to verify after fetch. */
  verifyPath?: string;
  /** Reuse existing cache if newer than maxAgeMs. Defaults to 1 hour. */
  maxAgeMs?: number;
  /** Force a fresh fetch even if cache exists. */
  refresh?: boolean;
};

export type FetchedSource = {
  repo: string;
  ref: string;
  cacheDir: string;
  fromCache: boolean;
};

export class SourceFetchError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "SourceFetchError";
  }
}

const DEFAULT_MAX_AGE_MS = 60 * 60 * 1000;

export async function fetchSource(rootDir: string, options: FetchSourceOptions): Promise<FetchedSource> {
  const cacheRoot = await resolveCacheRoot(rootDir);
  const slug = options.repo.replace("/", "__");
  const cacheDir = resolve(cacheRoot, slug, options.ref);
  const maxAgeMs = options.maxAgeMs ?? DEFAULT_MAX_AGE_MS;

  if (!options.refresh && (await isCacheFresh(cacheDir, maxAgeMs))) {
    if (!options.verifyPath || (await fs.pathExists(join(cacheDir, options.verifyPath)))) {
      return { repo: options.repo, ref: options.ref, cacheDir, fromCache: true };
    }
  }

  await fs.remove(cacheDir);
  await fs.ensureDir(dirname(cacheDir));

  try {
    await execa(
      "git",
      [
        "clone",
        "--depth",
        "1",
        "--branch",
        options.ref,
        "--single-branch",
        `https://github.com/${options.repo}.git`,
        cacheDir
      ],
      { stdio: "pipe" }
    );
  } catch (error) {
    // Branch-style clone may fail for commit SHAs; fall back to full clone + checkout.
    try {
      await fs.remove(cacheDir);
      await execa("git", ["clone", `https://github.com/${options.repo}.git`, cacheDir], { stdio: "pipe" });
      await execa("git", ["checkout", options.ref], { stdio: "pipe", cwd: cacheDir });
    } catch (innerError) {
      throw new SourceFetchError(
        `Failed to fetch ${options.repo}@${options.ref}. Check your network connection and that the ref exists.`,
        innerError ?? error
      );
    }
  }

  if (options.verifyPath && !(await fs.pathExists(join(cacheDir, options.verifyPath)))) {
    throw new SourceFetchError(
      `Source ${options.repo}@${options.ref} fetched but missing expected path: ${options.verifyPath}`
    );
  }

  return { repo: options.repo, ref: options.ref, cacheDir, fromCache: false };
}

/**
 * Read every SKILL.md under the given source directory, returning relative
 * skill paths (folder names) and full file contents for each tracked file.
 */
export async function readSkillsFromSource(
  cacheDir: string,
  skillsRelativePath: string
): Promise<Array<{ skillName: string; files: Array<{ path: string; content: string }> }>> {
  const skillsRoot = join(cacheDir, skillsRelativePath);
  if (!(await fs.pathExists(skillsRoot))) {
    throw new SourceFetchError(`Expected skills directory missing: ${skillsRelativePath}`);
  }

  const entries = await fs.readdir(skillsRoot, { withFileTypes: true });
  const result: Array<{ skillName: string; files: Array<{ path: string; content: string }> }> = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillName = entry.name;
    const skillDir = join(skillsRoot, skillName);
    const skillFile = join(skillDir, "SKILL.md");
    if (!(await fs.pathExists(skillFile))) continue;

    const files = await collectSkillFiles(skillDir);
    result.push({ skillName, files });
  }

  return result;
}

/**
 * Read a single skill folder's tracked files (SKILL.md + references/assets/scripts).
 */
export async function readSingleSkillFromSource(
  cacheDir: string,
  skillRelativePath: string
): Promise<Array<{ path: string; content: string }>> {
  const skillDir = join(cacheDir, skillRelativePath);
  if (!(await fs.pathExists(join(skillDir, "SKILL.md")))) {
    throw new SourceFetchError(`Expected SKILL.md not found at ${skillRelativePath}/SKILL.md`);
  }
  return collectSkillFiles(skillDir);
}

async function collectSkillFiles(skillDir: string): Promise<Array<{ path: string; content: string }>> {
  const files: Array<{ path: string; content: string }> = [];
  const allow = (rel: string): boolean => {
    const segments = rel.split(sep);
    if (segments[0] === "SKILL.md") return true;
    if (segments[0] === "references") return true;
    if (segments[0] === "assets") return true;
    if (segments[0] === "scripts") return true;
    return false;
  };

  for (const absolute of await walkFiles(skillDir)) {
    const rel = relative(skillDir, absolute);
    if (!allow(rel)) continue;
    const content = await fs.readFile(absolute, "utf8");
    files.push({ path: rel.replaceAll("\\", "/"), content });
  }

  return files.sort((a, b) => a.path.localeCompare(b.path));
}

async function walkFiles(rootDir: string): Promise<string[]> {
  const out: string[] = [];
  const stack: string[] = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        out.push(full);
      }
    }
  }
  return out;
}

async function resolveCacheRoot(rootDir: string): Promise<string> {
  const userCache = resolve(homedir(), ".mansa", "sources");
  await fs.ensureDir(userCache);
  return userCache;
}

async function isCacheFresh(cacheDir: string, maxAgeMs: number): Promise<boolean> {
  if (!(await fs.pathExists(cacheDir))) return false;
  const stat = await fs.stat(cacheDir);
  return Date.now() - stat.mtimeMs < maxAgeMs;
}
