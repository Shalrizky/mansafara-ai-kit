import { Command, Option } from "commander";
import pc from "picocolors";
import { addPackToConfig, readProjectConfig, serializeConfig, type PackConfig } from "../core/config.js";
import { readProjectLockfile, serializeLockfile, upsertManagedFile, upsertSource } from "../core/lockfile.js";
import { resolvePack } from "../core/registry.js";
import { createPackInstallActions } from "../core/pack-installer.js";
import { previewWriteActions, writeActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { logger } from "../utils/logger.js";

export type AddOptions = {
  scope?: "global" | "project";
  target?: "opencode" | "codex" | "both";
  mode?: string;
  as?: string;
  dryRun?: boolean;
};

export type AddPlan = {
  scope: "global" | "project";
  packs: string[];
  actions: WriteAction[];
  previews: WritePreview[];
  globalPreviewOnly: boolean;
};

export async function createAddPlan(packNames: string[], options: AddOptions = {}, cwd = process.cwd()): Promise<AddPlan> {
  const packs = packNames.map(resolvePack);
  const scope = options.scope ?? "project";

  if (scope === "global") {
    return {
      scope,
      packs: packs.map((pack) => pack.name),
      actions: [],
      previews: [],
      globalPreviewOnly: true
    };
  }

  const config = await readProjectConfig(cwd);
  const lockfile = await readProjectLockfile(cwd);
  
  const generatedActions: WriteAction[] = [];
  const target = options.target ?? config.activeTarget;
  for (const pack of packs) {
    const packActions = await createPackInstallActions(pack, {
      target,
      scope,
      cwd,
      dryRun: options.dryRun ?? false
    });
    generatedActions.push(...packActions);
  }

  const nextConfig = packs.reduce((current, pack) => {
    const packConfig: PackConfig = {
      enabled: true,
      scope,
      mode: options.mode ?? options.as ?? defaultPackMode(pack.type)
    };
    return addPackToConfig(current, pack.name, packConfig);
  }, config);

  // Track sources in lockfile
  let nextLockfile = generatedActions.reduce((current, action) => {
    const pack = findPackForAction(action.path, packs.map((p) => p.name));
    return upsertManagedFile(current, { path: action.path, pack, scope }, action.content);
  }, lockfile);

  for (const pack of packs) {
    nextLockfile = upsertSource(nextLockfile, pack.name, `https://github.com/${pack.source.repo}`, "latest");
  }

  const actions: WriteAction[] = [
    { path: "ai-stack.config.json", content: serializeConfig(nextConfig), description: "Mansafara project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ];

  return {
    scope,
    packs: packs.map((pack) => pack.name),
    actions,
    previews: await previewWriteActions(cwd, actions),
    globalPreviewOnly: false
  };
}

export function registerAddCommand(program: Command): void {
  program
    .command("add")
    .description("Add one or more Mansafara packs (installs upstream + configures agents).")
    .argument("<pack...>", "Pack names to add.")
    .addOption(new Option("--scope <scope>", "Pack scope.").choices(["project", "global"]).default("project"))
    .addOption(new Option("--target <target>", "Target AI tool.").choices(["opencode", "codex", "both"]))
    .option("--mode <mode>", "Pack mode.")
    .option("--as <type>", "Pack representation type.")
    .option("--dry-run", "Preview what would be installed without running anything.")
    .action(async (packNames: string[], options: AddOptions) => {
      const cwd = process.cwd();

      logger.title("Mansafara add");
      logger.item("Packs", packNames.join(", "));

      const plan = await createAddPlan(packNames, options, cwd);

      if (plan.globalPreviewOnly) {
        logger.info("Global pack registration noted. Global skill files are managed in ~/.mansafara/ai-kit/.");
        return;
      }

      if (options.dryRun) {
        logger.info(`\n${pc.dim("Managed file changes (dry run):")}`);
        printPreviews(plan.previews);
        return;
      }

      // Write Mansafara managed files (config, lockfile, AGENTS.md, agent files)
      logger.info(`\n${pc.dim("Mansafara managed files:")}`);
      const results = await writeActions(cwd, plan.actions);
      printPreviews(results);
    });
}

function defaultPackMode(type: string): string {
  return type === "mcp-tool" ? "mcp" : "skill";
}

function findPackForAction(path: string, packNames: string[]): string {
  if (path === "AGENTS.md") return "target-shared";
  if (path.startsWith(".codex/")) return "target-codex";
  if (path.startsWith(".opencode/")) return "target-opencode";
  const matchingPack = packNames.find((pack) => path.includes(pack));
  if (matchingPack) return `skill-${matchingPack}`;
  return "add";
}

function printPreviews(previews: Array<{ action: string; path: string }>): void {
  for (const preview of previews) {
    logger.list(`${preview.action.padEnd(9)} ${preview.path}`);
  }
}
