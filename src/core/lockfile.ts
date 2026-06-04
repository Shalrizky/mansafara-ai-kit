import { createHash } from "node:crypto";
import fs from "fs-extra";
import { resolveInsideRoot } from "./writer.js";

export type ManagedFileEntry = {
  path: string;
  pack: string;
  scope: "global" | "project";
  checksum: string;
};

export type SourceEntry = {
  source: string;
  version: string;
};

export type AiStackLockfile = {
  version: 1;
  managedFiles: ManagedFileEntry[];
  sources: Record<string, SourceEntry>;
};

export function createEmptyLockfile(): AiStackLockfile {
  return {
    version: 1,
    managedFiles: [],
    sources: {}
  };
}

export async function readProjectLockfile(rootDir: string): Promise<AiStackLockfile> {
  const lockfilePath = resolveInsideRoot(rootDir, "ai-stack.lock.json");
  const exists = await fs.pathExists(lockfilePath);

  if (!exists) {
    return createEmptyLockfile();
  }

  return parseLockfile(await fs.readFile(lockfilePath, "utf8"));
}

export function parseLockfile(content: string): AiStackLockfile {
  return JSON.parse(content) as AiStackLockfile;
}

export function checksumContent(content: string): string {
  return `sha256-${createHash("sha256").update(content).digest("hex")}`;
}

export function upsertManagedFile(
  lockfile: AiStackLockfile,
  entry: Omit<ManagedFileEntry, "checksum">,
  content: string
): AiStackLockfile {
  const checksum = checksumContent(content);
  const managedFile: ManagedFileEntry = { ...entry, checksum };
  const managedFiles = lockfile.managedFiles.filter((existing) => existing.path !== entry.path);

  return {
    ...lockfile,
    managedFiles: [...managedFiles, managedFile].sort((a, b) => a.path.localeCompare(b.path))
  };
}

export function removePackManagedFiles(lockfile: AiStackLockfile, pack: string): AiStackLockfile {
  return {
    ...lockfile,
    managedFiles: lockfile.managedFiles.filter((entry) => entry.pack !== pack)
  };
}

export function upsertSource(
  lockfile: AiStackLockfile,
  packName: string,
  source: string,
  version: string
): AiStackLockfile {
  return {
    ...lockfile,
    sources: {
      ...lockfile.sources,
      [packName]: { source, version }
    }
  };
}

export function serializeLockfile(lockfile: AiStackLockfile): string {
  return `${JSON.stringify(lockfile, null, 2)}\n`;
}
