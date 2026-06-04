import { previewWriteActions, writeActions, type WriteAction, type WritePreview, type WriteResult } from "../core/writer.js";
import type { ActiveTarget } from "../core/config.js";

export type GlobalSetupOptions = {
  target?: ActiveTarget;
};

export function createGlobalSetupActions(options: GlobalSetupOptions = {}): WriteAction[] {
  const target = options.target ?? "both";
  const actions: WriteAction[] = [];

  if (target === "opencode" || target === "both") {
    actions.push({
      path: ".config/opencode/opencode.json",
      description: "OpenCode global config",
      content: `{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [],
  "permission": {
    "edit": "ask",
    "bash": "ask"
  }
}
`
    });
  }

  if (target === "codex" || target === "both") {
    actions.push(
      {
        path: ".codex/config.toml",
        description: "Codex global config",
        content: `# Managed by Mansafara AI Kit.
hooks = false
plugins = false
`
      },
      {
        path: ".codex/rules/default.rules",
        description: "Codex global conservative rules",
        content: `# Managed by Mansafara AI Kit.
# Conservative global defaults. Hooks, plugins, installers, and network actions stay opt-in.

- Prefer native tool behavior before adding wrappers.
- Ask before running destructive shell commands.
- Do not install plugins, hooks, MCP servers, or native tools without explicit approval.
- Keep generated project files small, reviewable, and reversible.
`
      }
    );
  }

  return actions;
}

export async function previewGlobalSetupActions(homeDir: string, actions: WriteAction[]): Promise<WritePreview[]> {
  return withHomePrefix(await previewWriteActions(homeDir, actions));
}

export async function writeGlobalSetupActions(homeDir: string, actions: WriteAction[]): Promise<WriteResult[]> {
  return withHomePrefix(await writeActions(homeDir, actions));
}

function withHomePrefix<T extends { path: string }>(items: T[]): T[] {
  return items.map((item) => ({
    ...item,
    path: `~/${item.path.replaceAll("\\", "/")}`
  }));
}
