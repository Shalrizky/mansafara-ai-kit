import type { PackDefinition } from "./types.js";

export type CavemanMode = "passive" | "project-on" | "default-on";
export type CavemanScope = "global" | "project";

export type CavemanPackDefinition = PackDefinition<"caveman"> & {
  defaultMode: "passive";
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
};

export type CavemanDisablePlan = {
  pack: "caveman";
  scope: CavemanScope;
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
  modes: ["passive", "project-on", "default-on"],
  source: { repo: "JuliusBrussee/caveman", type: "github" },
  install: {
    opencode: [
      {
        method: "run-command",
        command: "npx",
        args: ["-y", "github:JuliusBrussee/caveman", "--", "--only", "opencode"],
        description: "Install Caveman for OpenCode"
      }
    ],
    codex: [
      {
        method: "run-command",
        command: "npx",
        args: ["-y", "skills", "add", "JuliusBrussee/caveman", "-a", "codex"],
        description: "Install Caveman for Codex"
      }
    ]
  },
  installInstructions: {
    skillContent: `# Caveman

Use Caveman as a source-first response style skill.
Do not rewrite Caveman logic — use the upstream skill from JuliusBrussee/caveman.
Source: https://github.com/JuliusBrussee/caveman
`,
    agentUpdates: [
      {
        agent: "engineer",
        instruction: "Caveman response-style skill is active. Use terse, high-density output. Do not rewrite Caveman logic."
      },
      {
        agent: "brainstorm",
        instruction: "Caveman response-style skill is active. Keep explorations concise and direct."
      }
    ],
    agentsMdRouting: "Caveman provides token-efficient response style. Use upstream skill from JuliusBrussee/caveman."
  }
};

export function getCavemanStatus(): CavemanStatus {
  return {
    pack: "caveman",
    scope: "global",
    mode: "passive",
    sourceFirst: true,
    generatedMarkerDetected: false,
    message: "Caveman defaults to global passive mode. Use `mansafara caveman enable` to activate."
  };
}

export function createCavemanEnablePlan(scope: CavemanScope, mode: CavemanMode = "passive"): CavemanEnablePlan {
  return {
    pack: "caveman",
    scope,
    mode,
    sourceFirstActions: [
      "Install Caveman skill via `npx -y skills add JuliusBrussee/caveman`.",
      "Install skill-only passive behavior by default.",
      "Patch global or project AGENTS.md with lockfile tracking when applied."
    ]
  };
}

export function createCavemanDisablePlan(scope: CavemanScope): CavemanDisablePlan {
  return {
    pack: "caveman",
    scope,
    message: "Caveman disabled. Managed files and AGENTS.md blocks were not removed; use `mansafara remove caveman` to fully uninstall."
  };
}
