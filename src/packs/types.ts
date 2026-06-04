export type PackDefinition<Name extends string = string> = {
  name: Name;
  defaultScope: "global" | "project";
  type: "skill" | "skill-pack" | "native-source-skill" | "native-integration" | "audit-tool" | "mcp-tool";
  targets: Array<"shared" | "opencode" | "codex">;
  risk: "safe" | "executable" | "network" | "auth";
  capabilities: string[];
  activatesOn?: string[];
  enhances?: string[];
  conflictsWith?: string[];
};
