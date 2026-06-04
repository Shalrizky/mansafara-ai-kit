import type { CapabilityNode } from "./capability-graph.js";

export type CompiledPolicy = {
  skills: string[];
  agents: string[];
  commands: string[];
  rules: string[];
  skipped: CapabilityNode[];
  blockedRisky: CapabilityNode[];
};

export function compilePolicy(capabilities: CapabilityNode[]): CompiledPolicy {
  const blockedRisky = capabilities.filter((capability) => capability.risk && capability.risk !== "safe");

  return {
    skills: idsFor(capabilities, "skill"),
    agents: idsFor(capabilities, "agent"),
    commands: idsFor(capabilities, "command"),
    rules: idsFor(capabilities, "rule"),
    skipped: capabilities.filter((capability) => capability.kind === "skip"),
    blockedRisky
  };
}

function idsFor(capabilities: CapabilityNode[], kind: CapabilityNode["kind"]): string[] {
  return capabilities
    .filter((capability) => capability.kind === kind)
    .map((capability) => capability.id)
    .sort((a, b) => a.localeCompare(b));
}
