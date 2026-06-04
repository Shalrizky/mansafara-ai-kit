import type { AdapterOptions, GeneratedFileAction } from "./shared.js";

const agentNames = ["brainstorm", "engineer", "designer", "research-auditor"] as const;
const commandNames = ["audit", "plan", "build", "design", "review", "update-docs"] as const;

export function createOpenCodeActions(options: AdapterOptions): GeneratedFileAction[] {
  return [
    {
      target: "opencode",
      path: "opencode.jsonc",
      content: createOpenCodeConfig(options),
      description: "OpenCode config"
    },
    ...agentNames.map((name) => ({
      target: "opencode" as const,
      path: `.opencode/agents/${name}.md`,
      content: createOpenCodeAgent(name),
      description: `OpenCode ${name} agent`
    })),
    ...commandNames.map((name) => ({
      target: "opencode" as const,
      path: `.opencode/commands/${name}.md`,
      content: createOpenCodeCommand(name),
      description: `OpenCode /${name} command`
    }))
  ];
}

function createOpenCodeConfig(options: AdapterOptions): string {
  return `// mansafara managed file
{
  "$schema": "https://opencode.ai/config.json",
  "mansafara": {
    "scope": "${options.scope}",
    "target": "${options.target}",
    "plugins": false
  }
}
`;
}

function createOpenCodeAgent(name: (typeof agentNames)[number]): string {
  const descriptions: Record<typeof name, string> = {
    brainstorm: "Explore options, clarify tradeoffs, and route work before implementation.",
    engineer: "Implement features, follow project skills, and run checks.",
    designer: "Handle UI and UX quality when frontend work is present.",
    "research-auditor": "Inspect project setup and recommend safe AI configuration."
  };

  return `# ${titleCase(name)}

${descriptions[name]}

- Read AGENTS.md and Mansafara-generated skills before acting.
- Prefer skills and commands over hooks or plugins unless explicitly approved.
- Do not install RTK, Caveman, or other native tools from this agent.
`;
}

function createOpenCodeCommand(name: (typeof commandNames)[number]): string {
  return `# /${name}

Run the Mansafara ${name} workflow for this project.

- Inspect relevant project files before making recommendations.
- Use generated skills when they match the task.
- Keep output actionable and safe by default.
`;
}

function titleCase(value: string): string {
  return value
    .split("-")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
