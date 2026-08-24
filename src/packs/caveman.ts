import type { Operation } from "../core/types.js";
import type { MansaTarget } from "../core/types.js";
import { homedir } from "node:os";
import { join } from "node:path";
import fs from "fs-extra";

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
 * Windows workaround: Caveman installer writes to %APPDATA%\opencode\ but
 * OpenCode may read from ~/.config/opencode/. After install, we move files
 * to the correct location.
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
            "$tmp=[IO.Path]::GetTempFileName()+'.ps1'; Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/JuliusBrussee/caveman/main/install.ps1' -OutFile $tmp -UseBasicParsing; & $tmp; Remove-Item $tmp -Force"
          ]
        : ["-c", "curl -fsSL https://raw.githubusercontent.com/JuliusBrussee/caveman/main/install.sh | bash"],
      requiresApproval: true,
      description: "Caveman official installer (auto-detects all agents on this machine)"
    }
  ];

  return operations;
}

/**
 * Windows post-install fix: Caveman installer writes to %APPDATA%\opencode\
 * but OpenCode reads from ~/.config/opencode/. Move files to the correct place.
 */
export async function fixCavemanWindowsPath(): Promise<string[]> {
  if (process.platform !== "win32") return [];
  const home = homedir();
  const appdata = process.env.APPDATA ?? join(home, "AppData", "Roaming");
  const wrongBase = join(appdata, "opencode");
  const correctBase = join(home, ".config", "opencode");
  const moved: string[] = [];

  // Move plugin
  const wrongPlugin = join(wrongBase, "plugins", "caveman");
  const correctPlugin = join(correctBase, "plugins", "caveman");
  if (await fs.pathExists(wrongPlugin)) {
    await fs.ensureDir(join(correctBase, "plugins"));
    await fs.remove(correctPlugin);
    await fs.move(wrongPlugin, correctPlugin);
    moved.push("plugins/caveman");
  }

  // Move commands
  const wrongCommands = join(wrongBase, "commands");
  const correctCommands = join(correctBase, "commands");
  if (await fs.pathExists(wrongCommands)) {
    await fs.ensureDir(correctCommands);
    const files = await fs.readdir(wrongCommands);
    for (const file of files) {
      if (file.startsWith("caveman")) {
        const from = join(wrongCommands, file);
        const to = join(correctCommands, file);
        await fs.remove(to);
        await fs.move(from, to);
        moved.push(`commands/${file}`);
      }
    }
  }

  return moved;
}
