import fs from "fs-extra";
import { z } from "zod";
import { resolveInsideRoot } from "./writer.js";

export type TargetName = "opencode" | "codex";
export type ActiveTarget = TargetName | "both";
export type ProjectScope = "global" | "project" | "both";
export type ProjectMode = "existing" | "new";

export type PackConfig = {
  enabled: boolean;
  scope: "global" | "project";
  mode: string;
};

export type AiStackConfig = {
  version: 1;
  targets: TargetName[];
  activeTarget: ActiveTarget;
  scope: ProjectScope;
  projectMode: ProjectMode;
  profile: string | null;
  packs: Record<string, PackConfig>;
  docs: {
    targets: string[];
    mode: "update-when-needed";
  };
  adapters: {
    opencode: {
      agents: boolean;
      commands: boolean;
      plugins: boolean;
    };
    codex: {
      agents: boolean;
      rules: boolean;
      hooks: boolean;
      plugins: boolean;
    };
  };
};

const packConfigSchema = z.object({
  enabled: z.boolean(),
  scope: z.enum(["global", "project"]),
  mode: z.string()
});

const configSchema: z.ZodType<AiStackConfig> = z.object({
  version: z.literal(1),
  targets: z.array(z.enum(["opencode", "codex"])),
  activeTarget: z.enum(["opencode", "codex", "both"]),
  scope: z.enum(["global", "project", "both"]),
  projectMode: z.enum(["existing", "new"]),
  profile: z.string().nullable(),
  packs: z.record(z.string(), packConfigSchema),
  docs: z.object({
    targets: z.array(z.string()),
    mode: z.literal("update-when-needed")
  }),
  adapters: z.object({
    opencode: z.object({
      agents: z.boolean(),
      commands: z.boolean(),
      plugins: z.boolean()
    }),
    codex: z.object({
      agents: z.boolean(),
      rules: z.boolean(),
      hooks: z.boolean(),
      plugins: z.boolean()
    })
  })
});

export function createDefaultConfig(): AiStackConfig {
  return {
    version: 1,
    targets: ["opencode", "codex"],
    activeTarget: "both",
    scope: "project",
    projectMode: "existing",
    profile: null,
    packs: {},
    docs: {
      targets: ["AGENTS.md", "README.md", "CONTRIBUTING.md", "CHANGELOG.md", "docs/**/*.md", "docs/**/*.mdx"],
      mode: "update-when-needed"
    },
    adapters: {
      opencode: {
        agents: true,
        commands: true,
        plugins: false
      },
      codex: {
        agents: true,
        rules: true,
        hooks: false,
        plugins: false
      }
    }
  };
}

export async function readProjectConfig(rootDir: string): Promise<AiStackConfig> {
  const configPath = resolveInsideRoot(rootDir, "ai-stack.config.json");
  const exists = await fs.pathExists(configPath);

  if (!exists) {
    // Auto-detect target from existing project files
    const config = createDefaultConfig();
    const hasOpenCode = await fs.pathExists(resolveInsideRoot(rootDir, ".opencode/opencode.json"))
      || await fs.pathExists(resolveInsideRoot(rootDir, ".opencode"));
    const hasCodex = await fs.pathExists(resolveInsideRoot(rootDir, ".codex"));

    if (hasOpenCode && !hasCodex) {
      config.activeTarget = "opencode";
      config.targets = ["opencode"];
    } else if (hasCodex && !hasOpenCode) {
      config.activeTarget = "codex";
      config.targets = ["codex"];
    }

    return config;
  }

  return parseConfig(await fs.readFile(configPath, "utf8"));
}

export function parseConfig(content: string): AiStackConfig {
  return configSchema.parse(JSON.parse(content));
}

export function serializeConfig(config: AiStackConfig): string {
  return `${JSON.stringify(config, null, 2)}\n`;
}

export function addPackToConfig(config: AiStackConfig, pack: string, packConfig: PackConfig): AiStackConfig {
  return {
    ...config,
    packs: {
      ...config.packs,
      [pack]: packConfig
    }
  };
}

export function removePackFromConfig(config: AiStackConfig, pack: string): AiStackConfig {
  const { [pack]: _removed, ...packs } = config.packs;
  return {
    ...config,
    packs
  };
}

export function addTargetsToConfig(config: AiStackConfig, target: ActiveTarget): AiStackConfig {
  const targets = target === "both" ? ["opencode", "codex"] : [target];
  const nextTargets = [...new Set([...config.targets, ...targets])] as TargetName[];

  return {
    ...config,
    targets: sortTargets(nextTargets),
    activeTarget: nextTargets.length === 2 ? "both" : nextTargets[0] ?? "opencode"
  };
}

export function removeTargetFromConfig(config: AiStackConfig, target: TargetName): AiStackConfig {
  const targets = config.targets.filter((existing) => existing !== target);
  const activeTarget = targets.length === 2 ? "both" : targets[0] ?? "opencode";

  return {
    ...config,
    targets: sortTargets(targets),
    activeTarget
  };
}

export function switchActiveTarget(config: AiStackConfig, target: ActiveTarget): AiStackConfig {
  return {
    ...config,
    activeTarget: target
  };
}

function sortTargets(targets: TargetName[]): TargetName[] {
  const order: TargetName[] = ["opencode", "codex"];
  return [...targets].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}
