import type { Recommendation } from "../audit/recommend.js";
import type { AiStackConfig } from "../core/config.js";
import { resolvePack, type RegistryPackDefinition } from "../core/registry.js";

export type CapabilityKind = "skill" | "command" | "agent" | "rule" | "skip" | "pack";
export type CapabilitySource = "audit" | "pack";
export type CapabilityRisk = "safe" | "executable" | "network" | "auth";

export type CapabilityNode = {
  id: string;
  kind: CapabilityKind;
  source: CapabilitySource;
  reason: string;
  risk?: CapabilityRisk;
};

export function createCapabilityGraph(recommendations: Recommendation[], config: AiStackConfig): CapabilityNode[] {
  return [
    ...recommendations.map((recommendation) => ({
      id: recommendation.id,
      kind: recommendation.kind,
      source: "audit" as const,
      reason: recommendation.reason
    })),
    ...createPackCapabilities(config)
  ];
}

function createPackCapabilities(config: AiStackConfig): CapabilityNode[] {
  return Object.entries(config.packs)
    .filter(([, packConfig]) => packConfig.enabled && packConfig.scope === "project")
    .flatMap(([packName]) => {
      const pack = resolvePack(packName);
      return [
        {
          id: pack.name,
          kind: "pack" as const,
          source: "pack" as const,
          reason: `Project pack ${pack.name} is enabled in ai-stack.config.json.`,
          risk: pack.risk
        },
        ...pack.capabilities.map((capability) => createPackCapability(pack, capability))
      ];
    });
}

function createPackCapability(pack: RegistryPackDefinition, capability: string): CapabilityNode {
  return {
    id: capability,
    kind: pack.type === "native-integration" ? "pack" : "skill",
    source: "pack",
    reason: `Provided by ${pack.name}.`,
    risk: pack.risk
  };
}
