import type { PackDefinition } from "./types.js";

export const superpowersPack: PackDefinition<"superpowers"> = {
  name: "superpowers",
  defaultScope: "project",
  type: "skill",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["planning", "methodology"],
  enhances: ["brainstorm", "engineer"]
};
