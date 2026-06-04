import { resolvePack, type PackName, type RegistryPackDefinition } from "./registry.js";

export function resolvePackNames(packNames: string[]): RegistryPackDefinition[] {
  return packNames.map(resolvePack);
}

export function assertPackName(packName: string): PackName {
  return resolvePack(packName).name;
}
