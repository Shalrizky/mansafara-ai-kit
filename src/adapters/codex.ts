import type { AdapterOptions, GeneratedFileAction } from "./shared.js";

const agentNames = ["brainstorm", "engineer", "designer", "research-auditor"] as const;

export function createCodexActions(options: AdapterOptions): GeneratedFileAction[] {
  return [
    {
      target: "codex",
      path: ".codex/config.toml",
      content: createCodexConfig(options),
      description: "Codex config"
    },
    ...agentNames.map((name) => ({
      target: "codex" as const,
      path: `.codex/agents/${name}.toml`,
      content: createCodexAgent(name),
      description: `Codex ${name} agent`
    })),
    {
      target: "codex",
      path: ".codex/rules/default.rules",
      content: codexDefaultRules,
      description: "Conservative Codex rules"
    },
    {
      target: "codex",
      path: ".codex/plugins/.gitkeep",
      content: "",
      description: "Codex plugins directory"
    }
  ];
}

function createCodexConfig(options: AdapterOptions): string {
  return `# mansafara managed file

[mansafara]
scope = "${options.scope}"
target = "${options.target}"
hooks = false
plugins = false

# Agents
${agentNames.map((n) => `agents = ["./agents/${n}.toml"]`).join("\n")}
`;
}

function createCodexAgent(name: (typeof agentNames)[number]): string {
  const descriptions: Record<typeof name, string> = {
    brainstorm: "Explore options and clarify tradeoffs before implementation.",
    engineer: "Implement changes with project skills and verification.",
    designer: "Handle UI and UX quality when frontend work is present.",
    "research-auditor": "Audit project setup and recommend safe AI configuration."
  };

  return `name = "${name}"
description = "${descriptions[name]}"

instructions = """
Read AGENTS.md and Mansafara-generated skills before acting.
Prefer skills and rules over hooks or plugins unless explicitly approved.
Do not install RTK, Caveman, or other native tools from this agent.
"""
`;
}

const codexDefaultRules = `# mansafara managed file

ask before:
- installing native tools
- enabling hooks
- enabling plugins
- modifying MCP configuration
- running network downloads

deny:
- deleting user-owned files not tracked by Mansafara lockfiles
- reimplementing RTK rewrite logic
- reimplementing Caveman logic
`;
