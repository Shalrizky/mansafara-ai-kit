import fs from "fs-extra";
import { resolveInsideRoot } from "./paths.js";
import { sha256 } from "./hash.js";
import type { LockFileEntry, MansaLockfile, Operation, PackLockState } from "./types.js";

export const LOCK_FILE = "mansa.lock.json";
export const LEGACY_LOCK_FILE = "ai-stack.lock.json";

export function createEmptyLockfile(rootDir: string): MansaLockfile {
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    projectRoot: rootDir,
    skillRoot: ".agents/skills",
    targets: {
      opencode: { enabled: false, files: [] },
      codex: { enabled: false, files: [] }
    },
    packs: {},
    tokenReducers: {},
    managedBlocks: []
  };
}

export async function readMansaLockfile(rootDir: string): Promise<MansaLockfile | null> {
  const lockPath = resolveInsideRoot(rootDir, LOCK_FILE);
  if (!(await fs.pathExists(lockPath))) {
    return null;
  }

  return JSON.parse(await fs.readFile(lockPath, "utf8")) as MansaLockfile;
}

export function serializeMansaLockfile(lockfile: MansaLockfile): string {
  return `${JSON.stringify(lockfile, null, 2)}\n`;
}

export function buildLockfile(rootDir: string, operations: Operation[], scopeHints?: { rtkScope?: Array<"global" | "project"> | undefined; cavemanScope?: Array<"global" | "project"> | undefined }): MansaLockfile {
  const lockfile = createEmptyLockfile(rootDir);

  for (const operation of operations) {
    if (operation.type === "writeFile") {
      const entry: LockFileEntry = {
        path: operation.path,
        managed: operation.managed,
        sha256: sha256(operation.content)
      };

      if (operation.owner.kind === "target") {
        lockfile.targets[operation.owner.target].enabled = true;
        lockfile.targets[operation.owner.target].files.push(entry);
      } else if (operation.owner.kind === "pack") {
        const existing = lockfile.packs[operation.owner.pack] ?? createPackLock(operation.owner.pack);
        existing.files.push(entry);
        if (operation.owner.pack === "superpowers") {
          existing.skills = unique([
            ...(existing.skills ?? []),
            operation.path.split("/")[2] ?? "unknown"
          ]).filter((skill) => skill !== "hallmark");
        }
        lockfile.packs[operation.owner.pack] = existing;
      }
    }

    if (operation.type === "patchManagedBlock") {
      lockfile.managedBlocks.push({
        path: operation.path,
        start: operation.start,
        end: operation.end,
        sha256: sha256(operation.content)
      });
    }
  }

  const rtkEnabled = operations.some((operation) => hasOwner(operation) && operation.owner.kind === "tokenReducer" && operation.owner.tokenReducer === "rtk");
  const cavemanEnabled = operations.some((operation) => hasOwner(operation) && operation.owner.kind === "tokenReducer" && operation.owner.tokenReducer === "caveman");

  lockfile.tokenReducers.rtk = {
    enabled: rtkEnabled,
    scope: scopeHints?.rtkScope ?? ["project"],
    proofCommands: ["rtk --version", "rtk gain", "rtk init --show"]
  };
  lockfile.tokenReducers.caveman = {
    enabled: cavemanEnabled,
    scope: scopeHints?.cavemanScope ?? ["project"],
    proofCommands: [
      "node bin/install.js --list",
      "npx -y github:JuliusBrussee/caveman -- --dry-run --only opencode"
    ]
  };

  sortLockfile(lockfile);
  return lockfile;
}

export function removePackFromLockfile(lockfile: MansaLockfile, pack: "superpowers" | "hallmark"): MansaLockfile {
  const next = structuredClone(lockfile);
  delete next.packs[pack];
  next.generatedAt = new Date().toISOString();
  return next;
}

export function allLockOwnedFiles(lockfile: MansaLockfile): LockFileEntry[] {
  return [
    ...lockfile.targets.opencode.files,
    ...lockfile.targets.codex.files,
    ...(lockfile.packs.superpowers?.files ?? []),
    ...(lockfile.packs.hallmark?.files ?? [])
  ];
}

function createPackLock(pack: "superpowers" | "hallmark"): PackLockState {
  return pack === "superpowers"
    ? {
        source: {
          repo: "obra/superpowers",
          ref: "main",
          sourcePath: "skills",
          mode: "shared-agents-flat-skills"
        },
        skills: [],
        files: []
      }
    : {
        source: {
          repo: "nutlope/hallmark",
          ref: "main",
          sourcePath: "skills/hallmark",
          mode: "shared-agents-ug-skill"
        },
        files: []
      };
}

function sortLockfile(lockfile: MansaLockfile): void {
  lockfile.targets.opencode.files.sort(byPath);
  lockfile.targets.codex.files.sort(byPath);
  lockfile.packs.superpowers?.files.sort(byPath);
  lockfile.packs.hallmark?.files.sort(byPath);
  lockfile.packs.superpowers?.skills?.sort();
}

function byPath(a: LockFileEntry, b: LockFileEntry): number {
  return a.path.localeCompare(b.path);
}

function hasOwner(operation: Operation): operation is Extract<Operation, { owner: unknown }> {
  return "owner" in operation;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
