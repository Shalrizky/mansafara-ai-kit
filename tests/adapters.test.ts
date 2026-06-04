import { describe, expect, it } from "vitest";
import { createCodexActions } from "../src/adapters/codex.js";
import { createOpenCodeActions } from "../src/adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../src/adapters/shared.js";

const options: AdapterOptions = {
  scope: "project",
  target: "both"
};

describe("shared adapter", () => {
  it("emits AGENTS.md and shared skills", () => {
    const actions = createSharedActions(options);
    const paths = actions.map((action) => action.path);

    expect(paths).toEqual([
      "AGENTS.md",
      ".agents/skills/code-review/SKILL.md",
      ".agents/skills/update-docs/SKILL.md"
    ]);
    expect(actions[0]?.content).toContain("mansafara:start project-base");
  });
});

describe("OpenCode adapter", () => {
  it("emits config, four agents, and six commands", () => {
    const actions = createOpenCodeActions(options);
    const paths = actions.map((action) => action.path);

    expect(paths).toContain(".opencode/opencode.json");
    expect(paths.filter((path) => path.startsWith(".opencode/agents/"))).toHaveLength(4);
    expect(paths.filter((path) => path.startsWith(".opencode/commands/"))).toHaveLength(6);
    expect(paths).toContain(".opencode/commands/update-docs.md");
  });
});

describe("Codex adapter", () => {
  it("emits config, four agents, and default rules", () => {
    const actions = createCodexActions(options);
    const paths = actions.map((action) => action.path);

    expect(paths).toContain(".codex/config.toml");
    expect(paths.filter((path) => path.startsWith(".codex/agents/"))).toHaveLength(4);
    expect(paths).toContain(".codex/rules/default.rules");
  });
});
