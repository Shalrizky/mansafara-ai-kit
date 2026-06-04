import type { ActiveTarget, TargetName } from "./config.js";

export function normalizeTarget(target: ActiveTarget): TargetName[] {
  return target === "both" ? ["opencode", "codex"] : [target];
}

export function normalizeScope(scope: string | undefined): "project" | "global" | "both" {
  if (scope === "global" || scope === "both") {
    return scope;
  }

  return "project";
}
