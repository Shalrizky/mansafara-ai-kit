import type { MansaPackId, MansaTarget, Operation, TokenReducerId } from "../core/types.js";

/**
 * Shared adapter — generates AGENTS.md managed block.
 * PLAN §13.1: Block must list targets, skill root, installed packs, and rules.
 * Content is dynamic based on selected options.
 */

export type SharedOperationOptions = {
  targets: MansaTarget[];
  packs: MansaPackId[];
  tokenReducers: TokenReducerId[];
};

export function createSharedOperations(options: SharedOperationOptions = {
  targets: ["opencode", "codex"],
  packs: ["superpowers", "hallmark"],
  tokenReducers: []
}): Operation[] {
  return [
    {
      type: "patchManagedBlock",
      path: "AGENTS.md",
      start: "<!-- mansafara:start project-base -->",
      end: "<!-- mansafara:end project-base -->",
      content: buildAgentsMdBlock(options),
      owner: { kind: "state" },
      description: "Shared Mansafara AGENTS.md block"
    }
  ];
}

function buildAgentsMdBlock(options: SharedOperationOptions): string {
  const lines: string[] = [
    "# Mansafara Project Setup",
    "",
    "Scope: project",
  ];

  if (options.targets.length > 0) {
    lines.push(`Target: ${options.targets.join(", ")}`);
  }

  lines.push("");
  lines.push("Use the generated skills and target-specific agents as lightweight workflow helpers.");
  lines.push("Keep setup safe by default: do not enable hooks, plugins, installers, or network actions without explicit approval.");
  lines.push("Prefer native upstream behavior for RTK and Caveman; do not reimplement their engines.");

  if (options.packs.length > 0) {
    lines.push("");
    lines.push("Installed packs:");
    for (const pack of options.packs) {
      lines.push(`- ${pack}`);
    }
  }

  if (options.tokenReducers.length > 0) {
    lines.push("");
    lines.push("Token reducers:");
    for (const reducer of options.tokenReducers) {
      lines.push(`- ${reducer}`);
    }
  }

  lines.push("");
  lines.push("Shared skill root: `.agents/skills/`");
  lines.push("Do not duplicate pack skills into `.opencode/skills/` or `.codex/skills/` unless explicitly requested.");

  return lines.join("\n");
}
