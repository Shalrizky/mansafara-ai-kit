import type { MansaPackId, MansaTarget, Operation } from "../core/types.js";
import { createCavemanOperations, type CavemanScopeOptions } from "./caveman.js";
import { createHallmarkOperations, createHallmarkOperationsSync } from "./hallmark.js";
import { createRtkOperations, type RtkScopeOptions } from "./rtk.js";
import { createSuperpowersOperations, createSuperpowersOperationsSync } from "./superpowers.js";

export const packIds = ["rtk", "caveman", "superpowers", "hallmark"] as const satisfies readonly MansaPackId[];

export type ReducerScopeOptions = {
  rtk?: RtkScopeOptions;
  caveman?: CavemanScopeOptions;
};

export function isMansaPackId(value: string): value is MansaPackId {
  return (packIds as readonly string[]).includes(value);
}

export function createPackOperationsSync(
  pack: MansaPackId,
  targets: MansaTarget[] = ["opencode", "codex"],
  scope: ReducerScopeOptions = {}
): Operation[] {
  switch (pack) {
    case "rtk":
      return createRtkOperations(scope.rtk);
    case "caveman":
      return createCavemanOperations(targets, scope.caveman);
    case "superpowers":
      return createSuperpowersOperationsSync({ targets });
    case "hallmark":
      return createHallmarkOperationsSync();
  }
}

export async function createPackOperationsAsync(
  pack: MansaPackId,
  rootDir: string,
  targets: MansaTarget[] = ["opencode", "codex"],
  scope: ReducerScopeOptions = {}
): Promise<Operation[]> {
  switch (pack) {
    case "rtk":
      return createRtkOperations(scope.rtk);
    case "caveman":
      return createCavemanOperations(targets, scope.caveman);
    case "superpowers":
      return createSuperpowersOperations(rootDir, { targets });
    case "hallmark":
      return createHallmarkOperations(rootDir, { targets });
  }
}
