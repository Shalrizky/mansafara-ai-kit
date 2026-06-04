import type { CapabilityNode } from "./capability-graph.js";

export function resolveCapabilityConflicts(capabilities: CapabilityNode[]): CapabilityNode[] {
  const resolved = new Map<string, CapabilityNode>();

  for (const capability of capabilities) {
    const key = `${capability.kind}:${capability.id}`;
    const existing = resolved.get(key);

    if (!existing) {
      resolved.set(key, capability);
      continue;
    }

    const risk = existing.risk ?? capability.risk;

    resolved.set(key, {
      ...existing,
      reason: mergeReasons(existing.reason, capability.reason),
      ...(risk ? { risk } : {})
    });
  }

  return [...resolved.values()];
}

function mergeReasons(first: string, second: string): string {
  return first === second ? first : `${first} ${second}`;
}
