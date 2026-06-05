import fs from "fs-extra";
import { z } from "zod";
import { resolveInsideRoot, selectTargets } from "./paths.js";
import type { MansaConfig, MansaPackId, MansaTargetSelection, TokenReducerId } from "./types.js";

export const CONFIG_FILE = "mansa.config.json";
export const LEGACY_CONFIG_FILE = "ai-stack.config.json";

const packSchema = z.enum(["rtk", "caveman", "superpowers", "hallmark"]);
const tokenReducerSchema = z.enum(["rtk", "caveman"]);

const configSchema = z.object({
  version: z.literal(1),
  targets: z.array(z.enum(["opencode", "codex"])),
  packs: z.array(packSchema),
  tokenReducers: z.array(tokenReducerSchema),
  skillRoot: z.literal(".agents/skills"),
  stateFiles: z.object({
    config: z.literal("mansa.config.json"),
    lock: z.literal("mansa.lock.json")
  }),
  installModes: z.record(packSchema, z.string()),
  options: z.object({
    overwriteUnmanaged: z.literal(false),
    writeToolLocalSkills: z.literal(false),
    useSymlinks: z.literal(false)
  })
});

export function createMansaConfig(options: {
  target?: MansaTargetSelection;
  packs?: MansaPackId[];
  tokenReducers?: TokenReducerId[];
} = {}): MansaConfig {
  const packs = unique<MansaPackId>(options.packs ?? ["superpowers", "hallmark"]);
  const tokenReducers = unique<TokenReducerId>(options.tokenReducers ?? []);

  return {
    version: 1,
    targets: selectTargets(options.target ?? "both"),
    packs,
    tokenReducers,
    skillRoot: ".agents/skills",
    stateFiles: {
      config: "mansa.config.json",
      lock: "mansa.lock.json"
    },
    installModes: {
      rtk: "cargo-git-native-init",
      caveman: "upstream-native-or-managed-project",
      superpowers: "shared-agents-flat-skills",
      hallmark: "shared-agents-ug-skill"
    },
    options: {
      overwriteUnmanaged: false,
      writeToolLocalSkills: false,
      useSymlinks: false
    }
  };
}

export async function readMansaConfig(rootDir: string): Promise<MansaConfig | null> {
  const configPath = resolveInsideRoot(rootDir, CONFIG_FILE);
  if (!(await fs.pathExists(configPath))) {
    return null;
  }

  return parseMansaConfig(await fs.readFile(configPath, "utf8"));
}

export function parseMansaConfig(content: string): MansaConfig {
  return configSchema.parse(JSON.parse(content));
}

export function serializeMansaConfig(config: MansaConfig): string {
  return `${JSON.stringify(config, null, 2)}\n`;
}

export async function detectLegacyState(rootDir: string): Promise<{ config: boolean; lock: boolean }> {
  return {
    config: await fs.pathExists(resolveInsideRoot(rootDir, LEGACY_CONFIG_FILE)),
    lock: await fs.pathExists(resolveInsideRoot(rootDir, "ai-stack.lock.json"))
  };
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
