import type { PackDefinition } from "./types.js";

export const hallmarkPack: PackDefinition<"hallmark"> = {
  name: "hallmark",
  defaultScope: "project",
  type: "skill",
  targets: ["shared"],
  risk: "safe",
  capabilities: ["ui-quality", "design-review"],
  activatesOn: ["react", "vite", "next", "shadcn", "radix"],
  enhances: ["designer", "frontend-ui"]
};
