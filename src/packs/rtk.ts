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
};

export type RtkDisablePlan = {
  pack: "rtk";
  target: RtkTarget;
  message: string;
};

export const rtkPack: PackDefinition<"rtk"> = {
  name: "rtk",
  defaultScope: "global",
  type: "native-integration",
  targets: ["shared", "opencode", "codex"],
  risk: "executable",
  capabilities: ["token-saving", "native-command-rewrite", "instruction-fallback"],
  source: { repo: "rtk-ai/rtk", type: "binary" },
  install: {
    shared: [
      {
        method: "binary-install",
        commands: [
          { platform: "macos", command: "brew", args: ["install", "rtk"], description: "Install RTK via Homebrew" },
          { platform: "linux", command: "sh", args: ["-c", "curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/refs/heads/master/install.sh | sh"], description: "Install RTK via quick install script" },
          { platform: "windows", command: "cargo", args: ["install", "--git", "https://github.com/rtk-ai/rtk"], description: "Install RTK via Cargo (requires Rust)" },
          { platform: "any", command: "cargo", args: ["install", "--git", "https://github.com/rtk-ai/rtk"], description: "Install RTK via Cargo (requires Rust)" }
        ]
      }
    ],
    opencode: [
      { method: "run-command", command: "rtk", args: ["init", "-g", "--opencode"], description: "Register RTK plugin with OpenCode" }
    ]
  },
  installInstructions: {
    skillContent: `# RTK Token Optimizer

Use RTK only through verified native integration.
If native support is unavailable, provide token-saving guidance; do not reimplement RTK rewrite logic.
Source: https://github.com/rtk-ai/rtk
`,
    agentUpdates: [
      {
        agent: "engineer",
        instruction: "RTK (Rust Token Killer) is available for token-saving. Use native RTK integration, do not reimplement its rewrite logic."
      }
    ],
    agentsMdRouting: "RTK provides token-saving via native binary integration. Do not reimplement RTK rewrite logic."
  }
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
    fallbackInstruction: rtkFallbackInstruction
  };
}

export function createRtkDisablePlan(target: RtkTarget): RtkDisablePlan {
  return {
    pack: "rtk",
    target,
    message: "RTK disabled. Managed files were not removed; use `mansafara remove rtk` to fully uninstall."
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
