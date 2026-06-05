import type { DoctorResult, Operation } from "../core/types.js";
import { access } from "node:fs/promises";
import { delimiter, join } from "node:path";

export type RtkScopeOptions = {
  scope?: Array<"global" | "project">;
};

/**
 * RTK operations.
 *
 * RTK is a global binary. Install = cargo install from git source.
 * Then `rtk init -g` sets up the Claude Code hook.
 * For OpenCode/Codex there is no native plugin — RTK is used as a
 * command wrapper (`rtk git status`, `rtk vitest`).
 *
 * Mansafara runs:
 * 1. cargo install --git https://github.com/rtk-ai/rtk
 * 2. rtk init -g (Claude Code hook)
 *
 * Then writes an AGENTS.md block telling OpenCode/Codex to use `rtk` explicitly.
 */
export function createRtkOperations(_options: RtkScopeOptions = {}): Operation[] {
  return [
    {
      type: "patchManagedBlock",
      path: "AGENTS.md",
      start: "<!-- mansafara:rtk:start -->",
      end: "<!-- mansafara:rtk:end -->",
      content: [
        "### RTK Command Guidance",
        "",
        "RTK is a command wrapper for token reduction. Prefer `rtk <command>` for verbose shell commands (git, pnpm, tests). Verify with `rtk gain` before relying on it.",
        "",
        "Note: RTK's global hook only auto-rewrites inside Claude Code. In OpenCode/Codex, call `rtk` explicitly."
      ].join("\n"),
      owner: { kind: "tokenReducer", tokenReducer: "rtk" },
      description: "RTK AGENTS.md command-wrapper guidance"
    },
    {
      type: "nativeCommand",
      command: "cargo",
      args: ["install", "--git", "https://github.com/rtk-ai/rtk"],
      requiresApproval: true,
      description: "Install RTK binary (requires Cargo + C++ linker)"
    },
    {
      type: "nativeCommand",
      command: "rtk",
      args: ["init", "-g"],
      requiresApproval: true,
      description: "RTK global hook init (Claude Code) after rtk gain proof"
    }
  ];
}

export async function detectRtk(envPath = process.env.PATH ?? ""): Promise<DoctorResult> {
  const found = await findExecutableOnPath("rtk", envPath);
  return {
    ok: found !== null,
    warnings: found ? ["Run `rtk gain` to prove this is Rust Token Killer."] : ["RTK binary not found."],
    errors: []
  };
}

async function findExecutableOnPath(command: string, envPath: string): Promise<string | null> {
  const extensions = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  for (const entry of envPath.split(delimiter).filter(Boolean)) {
    for (const extension of extensions) {
      const candidate = join(entry, `${command}${extension}`);
      try {
        await access(candidate);
        return candidate;
      } catch {
        // keep looking
      }
    }
  }
  return null;
}
