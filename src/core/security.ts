import { resolveInsideRoot } from "./writer.js";

export const blockedRiskyIntegrations = [
  "hooks",
  "plugins",
  "mcp-config",
  "native-installers",
  "native-init",
  "network-downloads",
  "global-writes"
] as const;

export function assertProjectLocalPath(rootDir: string, relativePath: string): string {
  return resolveInsideRoot(rootDir, relativePath);
}

export function isRiskyIntegrationBlocked(integration: string): boolean {
  return blockedRiskyIntegrations.includes(integration as (typeof blockedRiskyIntegrations)[number]);
}
