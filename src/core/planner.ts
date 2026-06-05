import { createCodexOperations } from "../adapters/codex.js";
import { createOpenCodeOperations } from "../adapters/opencode.js";
import { createSharedOperations } from "../adapters/shared.js";
import { createMansaConfig } from "./config.js";
import { readMansaLockfile, removePackFromLockfile, serializeMansaLockfile } from "./lockfile.js";
import { selectTargets } from "./paths.js";
import type { MansaPackId, MansaTargetSelection, Operation, OperationPlan, TokenReducerId } from "./types.js";
import { createPackOperationsSync, createPackOperationsAsync, isMansaPackId, type ReducerScopeOptions } from "../packs/index.js";

const SUPERPOWERS_PLUGIN_SPEC = "superpowers@git+https://github.com/obra/superpowers.git";

export type BuildPlanOptions = {
  target?: MansaTargetSelection;
  packs?: MansaPackId[];
  tokenReducers?: TokenReducerId[];
  rtkScope?: Array<"global" | "project">;
  cavemanScope?: Array<"global" | "project">;
};

function buildReducerScope(options: BuildPlanOptions): ReducerScopeOptions {
  return {
    rtk: {
      scope: options.rtkScope ?? ["project"]
    },
    caveman: {
      scope: options.cavemanScope ?? ["project"]
    }
  };
}

/**
 * Synchronous plan builder (no network). Uses fallback/placeholder skill content.
 * Suitable for dry-run previews, tests, and offline mode.
 */
export function createSetupPlan(options: BuildPlanOptions = {}): OperationPlan {
  const target = options.target ?? "both";
  const packs = options.packs ?? ["superpowers", "hallmark"];
  const tokenReducers = options.tokenReducers ?? [];
  const targets = selectTargets(target);
  const config = createMansaConfig({ target, packs, tokenReducers });

  const operations: Operation[] = [...createSharedOperations({ targets, packs, tokenReducers })];

  const superpowersSelected = packs.includes("superpowers");

  for (const selectedTarget of targets) {
    if (selectedTarget === "opencode") {
      const plugins = superpowersSelected ? [SUPERPOWERS_PLUGIN_SPEC] : [];
      operations.push(...createOpenCodeOperations(plugins));
    } else {
      operations.push(...createCodexOperations());
    }
  }

  for (const pack of packs) {
    operations.push(...createPackOperationsSync(pack, targets, buildReducerScope(options)));
  }

  for (const reducer of tokenReducers) {
    operations.push(...createPackOperationsSync(reducer, targets, buildReducerScope(options)));
  }

  return {
    config,
    operations: dedupeOperations(operations),
    scope: {
      rtk: options.rtkScope ?? (tokenReducers.includes("rtk") ? ["project"] : []),
      caveman: options.cavemanScope ?? (tokenReducers.includes("caveman") ? ["project"] : [])
    }
  };
}

/**
 * Async plan builder (with network). Fetches real upstream skill content.
 * Used for actual `mansa init` / `mansa add` execution.
 */
export async function createSetupPlanAsync(rootDir: string, options: BuildPlanOptions = {}): Promise<OperationPlan> {
  const target = options.target ?? "both";
  const packs = options.packs ?? ["superpowers", "hallmark"];
  const tokenReducers = options.tokenReducers ?? [];
  const targets = selectTargets(target);
  const config = createMansaConfig({ target, packs, tokenReducers });

  const operations: Operation[] = [...createSharedOperations({ targets, packs, tokenReducers })];

  const superpowersSelected = packs.includes("superpowers");

  for (const selectedTarget of targets) {
    if (selectedTarget === "opencode") {
      const plugins = superpowersSelected ? [SUPERPOWERS_PLUGIN_SPEC] : [];
      operations.push(...createOpenCodeOperations(plugins));
    } else {
      operations.push(...createCodexOperations());
    }
  }

  for (const pack of packs) {
    const ops = await createPackOperationsAsync(pack, rootDir, targets, buildReducerScope(options));
    operations.push(...ops);
  }

  for (const reducer of tokenReducers) {
    const ops = await createPackOperationsAsync(reducer, rootDir, targets, buildReducerScope(options));
    operations.push(...ops);
  }

  return {
    config,
    operations: dedupeOperations(operations),
    scope: {
      rtk: options.rtkScope ?? (tokenReducers.includes("rtk") ? ["project"] : []),
      caveman: options.cavemanScope ?? (tokenReducers.includes("caveman") ? ["project"] : [])
    }
  };
}

export async function createRemovePlan(rootDir: string, packNames: string[]): Promise<{ operations: Operation[]; lockfileContent: string }> {
  const lockfile = await readMansaLockfile(rootDir);
  if (!lockfile) {
    throw new Error("No mansa.lock.json found. Remove uses lockfile-owned files only.");
  }

  const operations: Operation[] = [];
  let nextLockfile = lockfile;

  for (const packName of packNames) {
    if (!isMansaPackId(packName) || (packName !== "superpowers" && packName !== "hallmark")) {
      continue;
    }

    for (const entry of lockfile.packs[packName]?.files ?? []) {
      operations.push({
        type: "deleteFile",
        path: entry.path,
        expectedSha256: entry.sha256,
        description: `Remove lockfile-owned ${packName} file`
      });
    }
    nextLockfile = removePackFromLockfile(nextLockfile, packName);
  }

  return { operations, lockfileContent: serializeMansaLockfile(nextLockfile) };
}

function dedupeOperations(operations: Operation[]): Operation[] {
  const byKey = new Map<string, Operation>();
  for (const operation of operations) {
    const key = operation.type === "nativeCommand"
      ? `native:${operation.command}:${operation.args.join(" ")}`
      : `${operation.type}:${operation.path}`;
    byKey.set(key, operation);
  }
  return [...byKey.values()];
}
