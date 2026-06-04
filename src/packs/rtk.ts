import { access } from "node:fs/promises";
import { delimiter, join } from "node:path";
import type { PackDefinition } from "./types.js";

export type RtkTarget = "opencode" | "codex" | "both";

export type RtkStatus = {
  binary: "rtk";
  available: boolean;
  path: string | null;
  nativeAutoRewriteVerified: boolean;
  fallbackInstruction: string;
};

export type RtkEnablePlan = {
  pack: "rtk";
  scope: "global";
  target: RtkTarget;
  nativeFirstActions: string[];
  fallbackInstruction: string;
  executed: false;
};

export type RtkDisablePlan = {
  pack: "rtk";
  target: RtkTarget;
  removedFiles: false;
  message: string;
};

export const rtkPack: PackDefinition<"rtk"> = {
  name: "rtk",
  defaultScope: "global",
  type: "native-integration",
  targets: ["shared", "opencode", "codex"],
  risk: "executable",
  capabilities: ["token-saving", "native-command-rewrite", "instruction-fallback"]
};

export const rtkFallbackInstruction =
  "Use RTK only through verified native integration. If native support is unavailable, provide token-saving guidance; do not reimplement RTK rewrite logic.";

export async function detectRtkBinary(envPath = process.env.PATH ?? ""): Promise<RtkStatus> {
  const foundPath = await findExecutableOnPath("rtk", envPath);

  return {
    binary: "rtk",
    available: foundPath !== null,
    path: foundPath,
    nativeAutoRewriteVerified: false,
    fallbackInstruction: rtkFallbackInstruction
  };
}

export function createRtkEnablePlan(target: RtkTarget): RtkEnablePlan {
  return {
    pack: "rtk",
    scope: "global",
    target,
    nativeFirstActions: [
      "Detect the upstream RTK binary.",
      "Use official RTK setup/init only after explicit user approval.",
      `Enable target adapter instructions for ${target}.`,
      "Fall back to shared token-saving instructions when native support is not verified."
    ],
    fallbackInstruction: rtkFallbackInstruction,
    executed: false
  };
}

export function createRtkDisablePlan(target: RtkTarget): RtkDisablePlan {
  return {
    pack: "rtk",
    target,
    removedFiles: false,
    message: "RTK disable is planned only in Phase 4; no managed files or native configuration were removed."
  };
}

async function findExecutableOnPath(command: string, envPath: string): Promise<string | null> {
  const extensions = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  const pathEntries = envPath.split(delimiter).filter(Boolean);

  for (const entry of pathEntries) {
    for (const extension of extensions) {
      const candidate = join(entry, `${command}${extension}`);
      if (await isExecutable(candidate)) {
        return candidate;
      }
    }
  }

  return null;
}

async function isExecutable(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
