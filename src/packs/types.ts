export type AgentUpdate = {
  agent: "brainstorm" | "engineer" | "designer" | "research-auditor";
  instruction: string;
};

export type PackInstallInstructions = {
  skillContent: string;
  agentUpdates?: AgentUpdate[];
  agentsMdRouting?: string;
};

/**
 * How Mansafara should install a pack for a specific target.
 *
 * - `npx-skill`: Run `npx -y skills add <repo>` (standard skill installer).
 * - `opencode-plugin`: Add entry to `.opencode/opencode.json` plugin array.
 * - `binary-install`: Run a binary install command (brew, cargo, curl, etc.).
 * - `npm-global`: Run `npm i -g <package>` for MCP tools.
 * - `run-command`: Run an arbitrary install/init command.
 * - `manual`: No automated install — show instructions to the user.
 */
export type TargetInstallStep =
  | { method: "npx-skill"; repo: string; skill?: string }
  | { method: "opencode-plugin"; pluginSpec: string }
  | { method: "binary-install"; commands: PlatformCommand[] }
  | { method: "npm-global"; packageName: string }
  | { method: "run-command"; command: string; args: string[]; description: string }
  | { method: "manual"; instructions: string };

export type PlatformCommand = {
  platform: "any" | "macos" | "linux" | "windows";
  command: string;
  args: string[];
  description: string;
};

/**
 * Per-target install configuration.
 * When Mansafara adds a pack, it runs these steps for each matching target.
 */
export type PackInstallConfig = {
  opencode?: TargetInstallStep[];
  codex?: TargetInstallStep[];
  shared?: TargetInstallStep[];
};

/**
 * Upstream source metadata for lockfile tracking.
 */
export type PackSourceInfo = {
  repo: string;
  type: "github" | "binary" | "mcp" | "npm";
};

export type PackDefinition<Name extends string = string> = {
  name: Name;
  defaultScope: "global" | "project";
  type: "skill" | "skill-pack" | "native-source-skill" | "native-integration" | "audit-tool" | "mcp-tool";
  targets: Array<"shared" | "opencode" | "codex">;
  risk: "safe" | "executable" | "network" | "auth";
  capabilities: string[];
  source: PackSourceInfo;
  install: PackInstallConfig;
  activatesOn?: string[];
  enhances?: string[];
  conflictsWith?: string[];
  installInstructions?: PackInstallInstructions;
};
