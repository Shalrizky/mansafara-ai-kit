import type { AdapterOptions, GeneratedFileAction } from "./shared.js";

const agentNames = ["brainstorm", "engineer", "designer", "research-auditor"] as const;
const commandNames = ["audit", "plan", "build", "design", "review", "update-docs"] as const;

export function createOpenCodeActions(options: AdapterOptions): GeneratedFileAction[] {
  return [
    {
      target: "opencode",
      path: ".opencode/opencode.json",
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
    })),
    {
      target: "opencode",
      path: ".opencode/plugins/.gitkeep",
      content: "",
      description: "OpenCode plugins directory"
    },
    {
      target: "opencode",
      path: ".opencode/package.json",
      content: "{\n  \"name\": \"opencode-plugins\",\n  \"version\": \"1.0.0\",\n  \"private\": true\n}\n",
      description: "OpenCode plugins package.json"
    }
  ];
}

function createOpenCodeConfig(options: AdapterOptions): string {
  return `{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [],
  "agent": [
    ${agentNames.map((n) => `"./.opencode/agents/${n}.md"`).join(",\n    ")}
  ],
  "skills": {
    "paths": ["./.agents/skills"]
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

Execute the ${name} command using available tools and Mansafara methodology.
`;
}


function titleCase(value: string): string {
  return value
    .split("-")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
