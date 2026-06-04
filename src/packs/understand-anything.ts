import type { PackDefinition } from "./types.js";

export const understandAnythingPack: PackDefinition<"understand-anything"> = {
  name: "understand-anything",
  defaultScope: "project",
  type: "audit-tool",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["research", "project-understanding"],
  enhances: ["research-auditor", "audit"]
};
