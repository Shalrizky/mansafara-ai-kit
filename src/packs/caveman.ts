export type CavemanMode = "passive" | "project-on" | "default-on";
export type CavemanScope = "global" | "project";

export type CavemanPackDefinition = {
  name: "caveman";
  defaultScope: "global";
  defaultMode: "passive";
  type: "native-source-skill";
  targets: Array<"shared" | "opencode" | "codex">;
  risk: "safe";
  capabilities: string[];
  modes: CavemanMode[];
};

export type CavemanStatus = {
  pack: "caveman";
  scope: "global";
  mode: "passive";
  sourceFirst: true;
  generatedMarkerDetected: false;
  message: string;
};

export type CavemanEnablePlan = {
  pack: "caveman";
  scope: CavemanScope;
  mode: CavemanMode;
  sourceFirstActions: string[];
  patchedFiles: false;
  executed: false;
};

export type CavemanDisablePlan = {
  pack: "caveman";
  scope: CavemanScope;
  removedFiles: false;
  message: string;
};

export const cavemanPack: CavemanPackDefinition = {
  name: "caveman",
  defaultScope: "global",
  defaultMode: "passive",
  type: "native-source-skill",
  targets: ["shared", "opencode", "codex"],
  risk: "safe",
  capabilities: ["response-style", "source-first-skill", "global-passive-default"],
  modes: ["passive", "project-on", "default-on"]
};

export function getCavemanStatus(): CavemanStatus {
  return {
    pack: "caveman",
    scope: "global",
    mode: "passive",
    sourceFirst: true,
    generatedMarkerDetected: false,
    message: "Caveman defaults to global passive mode. Phase 4 does not patch AGENTS.md or install source files."
  };
}

export function createCavemanEnablePlan(scope: CavemanScope, mode: CavemanMode = "passive"): CavemanEnablePlan {
  return {
    pack: "caveman",
    scope,
    mode,
    sourceFirstActions: [
      "Resolve Caveman from upstream/source skill when pack wiring is available.",
      "Install skill-only passive behavior by default.",
      "Patch global or project AGENTS.md only in a later apply phase with lockfile tracking."
    ],
    patchedFiles: false,
    executed: false
  };
}

export function createCavemanDisablePlan(scope: CavemanScope): CavemanDisablePlan {
  return {
    pack: "caveman",
    scope,
    removedFiles: false,
    message: "Caveman disable is planned only in Phase 4; no managed files or AGENTS.md blocks were removed."
  };
}
