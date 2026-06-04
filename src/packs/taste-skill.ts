import type { PackDefinition } from "./types.js";

export const tasteSkillPack: PackDefinition<"taste-skill"> = {
  name: "taste-skill",
  defaultScope: "project",
  type: "skill",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["taste", "product-quality"],
  activatesOn: ["react", "vite", "next"],
  enhances: ["designer", "hallmark"]
};
