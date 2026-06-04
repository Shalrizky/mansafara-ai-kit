import type { PackDefinition } from "./types.js";

export const eccPack: PackDefinition<"ecc"> = {
  name: "ecc",
  defaultScope: "project",
  type: "skill",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["execution-control", "collaboration"],
  enhances: ["engineer", "review"]
};
