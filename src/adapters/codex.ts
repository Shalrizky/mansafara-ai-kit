import type { Operation } from "../core/types.js";

/**
 * Codex adapter — generates minimal Codex project scaffold.
 * PLAN §12.2: config.toml should be minimal, use comments for managed markers.
 * Upstream Codex does not support custom [mansafara] TOML sections.
 */
export function createCodexOperations(): Operation[] {
  return [
    write(".codex/config.toml", [
      "# Managed by Mansafara AI Kit only where marked.",
      "",
      "[features]",
      "# Enable only if user selected features that require it.",
      "# multi_agent = true",
      ""
    ].join("\n"), "Codex project config"),
    write(".codex/agents/example-agent.toml", "name = \"example-agent\"\ndescription = \"Use shared Mansafara project skills.\"\n\ninstructions = \"\"\"\nRead AGENTS.md and load relevant skills from .agents/skills.\n\"\"\"\n", "Codex example agent"),
    write(".codex/plugins/example/.codex-plugin/plugin.json", "{\n  \"name\": \"mansafara-example\",\n  \"version\": \"0.0.0\",\n  \"description\": \"Disabled example plugin scaffold\",\n  \"enabled\": false\n}\n", "Codex disabled plugin example")
  ];
}

function write(path: string, content: string, description: string): Operation {
  return {
    type: "writeFile",
    path,
    content,
    owner: { kind: "target", target: "codex" },
    managed: "file",
    description
  };
}
