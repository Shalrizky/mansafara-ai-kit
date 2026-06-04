import type { PackDefinition } from "./types.js";

export const codegraphPack: PackDefinition<"codegraph"> = {
  name: "codegraph",
  defaultScope: "project",
  type: "mcp-tool",
  targets: ["shared"],
  risk: "network",
  capabilities: ["code-map", "graph-analysis"],
  enhances: ["research-auditor"]
};
