import type { Operation } from "../core/types.js";
import type { MansaTarget } from "../core/types.js";

export type CavemanScopeOptions = {
  scope?: Array<"global" | "project">;
};

/**
 * Caveman operations.
 *
 * Caveman's official installer auto-detects ALL agents on the machine and
 * installs for each one. It is NOT tool-specific — one install covers
 * OpenCode, Codex, Claude Code, Cursor, etc.
 *
 * On Windows: irm .../install.ps1 | iex
 * On macOS/Linux: curl .../install.sh | bash
 *
 * Mansafara runs the upstream installer directly.
 */
export function createCavemanOperations(
  _targets: MansaTarget[] = ["opencode", "codex"],
  _options: CavemanScopeOptions = {}
): Operation[] {
  const isWindows = process.platform === "win32";

  const operations: Operation[] = [
    {
      type: "patchManagedBlock",
      path: "AGENTS.md",
      start: "<!-- mansafara:caveman:start -->",
      end: "<!-- mansafara:caveman:end -->",
      content: [
        "### Caveman Guidance",
        "",
        "Caveman is an upstream native/token-reduction style integration. Use its official installer or skill commands only after explicit approval; do not reimplement Caveman behavior."
      ].join("\n"),
      owner: { kind: "tokenReducer", tokenReducer: "caveman" },
      description: "Caveman AGENTS.md guidance"
    },
    {
      type: "nativeCommand",
      command: isWindows ? "powershell" : "bash",
      args: isWindows
        ? [
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            // Download to a temp file then run as a script file. Running via
            // `iex` fails because install.ps1 uses a $Args variable that
            // conflicts with PowerShell's automatic $args.
            "$tmp=[IO.Path]::GetTempFileName()+'.ps1'; Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/JuliusBrussee/caveman/main/install.ps1' -OutFile $tmp -UseBasicParsing; & $tmp; Remove-Item $tmp -Force"
          ]
        : ["-c", "curl -fsSL https://raw.githubusercontent.com/JuliusBrussee/caveman/main/install.sh | bash"],
      requiresApproval: true,
      description: "Caveman official installer (auto-detects all agents on this machine)"
    }
  ];

  return operations;
}
