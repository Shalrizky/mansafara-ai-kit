import type { Operation } from "../core/types.js";

/**
 * Build the opencode.json content with optional plugin entries.
 * PLAN §11.2: minimal opencode.json = { "$schema", "plugin" }.
 * OpenCode auto-discovers .agents/skills/ as a compatibility fallback (upstream docs),
 * so no explicit skills.paths config is needed.
 */
export function buildOpenCodeJsonContent(plugins: string[] = []): string {
  const config: Record<string, unknown> = {
    "$schema": "https://opencode.ai/config.json",
    "plugin": plugins
  };
  return `${JSON.stringify(config, null, 2)}\n`;
}

export function createOpenCodeOperations(plugins: string[] = []): Operation[] {
  return [
    write(".opencode/agents/example-agent.md", "# Example Agent\n\nUse project skills from `.agents/skills/` when relevant.\n", "OpenCode example agent"),
    write(".opencode/commands/example-command.md", "# /example-command\n\nRun a small project-aware workflow using AGENTS.md and shared skills.\n", "OpenCode example command"),
    write(".opencode/plugins/example-plugin.ts", "export const ExamplePlugin = async () => ({ name: \"mansafara-example\" });\n", "OpenCode example plugin"),
    write(".opencode/tools/example-tool.ts", "export const exampleTool = { description: \"Mansafara example local tool\" };\n", "OpenCode example tool"),
    write(".opencode/package.json", "{\n  \"name\": \"mansafara-opencode-local\",\n  \"private\": true,\n  \"type\": \"module\"\n}\n", "OpenCode local package"),
    {
      type: "writeFile",
      path: "opencode.json",
      content: buildOpenCodeJsonContent(plugins),
      owner: { kind: "target", target: "opencode" },
      managed: "file",
      description: "OpenCode project config"
    }
  ];
}

function write(path: string, content: string, description: string): Operation {
  return {
    type: "writeFile",
    path,
    content,
    owner: { kind: "target", target: "opencode" },
    managed: "file",
    description
  };
}
