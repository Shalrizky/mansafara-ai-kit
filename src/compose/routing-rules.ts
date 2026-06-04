import type { CompiledPolicy } from "./policy-compiler.js";

export type RoutingRule = {
  capability: string;
  routeTo: "skill" | "agent" | "command" | "rule";
};

export function createRoutingRules(policy: CompiledPolicy): RoutingRule[] {
  return [
    ...policy.skills.map((capability) => ({ capability, routeTo: "skill" as const })),
    ...policy.agents.map((capability) => ({ capability, routeTo: "agent" as const })),
    ...policy.commands.map((capability) => ({ capability, routeTo: "command" as const })),
    ...policy.rules.map((capability) => ({ capability, routeTo: "rule" as const }))
  ];
}
