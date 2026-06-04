import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import { createDefaultConfig, serializeConfig, type ActiveTarget, type AiStackConfig, type PackConfig, type ProjectScope, type TargetName } from "../core/config.js";
import { createEmptyLockfile, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { resolveConsentedInstallSteps } from "../core/pack-installer.js";
import { createPackSkillActions, resolvePack, type PackName } from "../core/registry.js";
import { previewWriteActions, type WriteAction, type WritePreview } from "../core/writer.js";

export type InitPreset = "minimal" | "recommended" | "full";

export type NewProjectProfileOptions = {
  target?: ActiveTarget;
  scope?: ProjectScope;
  profile?: string;
  preset?: InitPreset;
};

export type NewProjectProfilePlan = {
  config: AiStackConfig;
  preset: InitPreset;
  profile: string | null;
  packs: PackName[];
  actions: WriteAction[];
  previews: WritePreview[];
};

export async function createNewProjectProfilePlan(
  options: NewProjectProfileOptions = {},
  cwd = process.cwd()
): Promise<NewProjectProfilePlan> {
  const preset = options.preset ?? "recommended";
  const target = options.target ?? "both";
  const packs = packsForPreset(preset);
  const config = createNewProjectConfig({ ...options, preset }, packs);
  const generatedActions = [
    ...createNewProjectTargetActions(preset, {
      scope: options.scope ?? "project",
      target
    }),
    ...packs.flatMap((pack) => {
      const resolvedPack = resolvePack(pack);
      const hasSourceRoute = resolveConsentedInstallSteps(resolvedPack, targetToWritePolicy(target)).length > 0;
      return hasSourceRoute ? [] : createPackSkillActions(resolvedPack);
    })
  ];
  const lockfile = generatedActions.reduce(
    (current, action) => upsertManagedFile(current, { path: action.path, pack: inferPackForAction(action.path), scope: "project" }, action.content),
    createEmptyLockfile()
  );
  const actions = dedupeActions([
    { path: "ai-stack.config.json", content: serializeConfig(config), description: "Mansafara new project config" },
    { path: "ai-stack.lock.json", content: serializeLockfile(lockfile), description: "Mansafara new project lockfile" },
    ...generatedActions
  ]);

  return {
    config,
    preset,
    profile: config.profile,
    packs,
    actions,
    previews: await previewWriteActions(cwd, actions)
  };
}

function createNewProjectConfig(options: NewProjectProfileOptions, packs: PackName[]): AiStackConfig {
  const target = options.target ?? "both";
  const packConfig: PackConfig = {
    enabled: true,
    scope: "project",
    mode: "skill"
  };

  return {
    ...createDefaultConfig(),
    targets: targetToTargets(target),
    activeTarget: target,
    scope: options.scope ?? "project",
    projectMode: "new",
    profile: options.profile ?? null,
    packs: Object.fromEntries(packs.map((pack) => [pack, packConfig]))
  };
}

function createNewProjectTargetActions(preset: InitPreset, options: AdapterOptions): WriteAction[] {
  const sharedActions = createSharedActions(options);
  const openCodeActions = options.target === "opencode" || options.target === "both" ? createOpenCodeActions(options) : [];
  const codexActions = options.target === "codex" || options.target === "both" ? createCodexActions(options) : [];

  if (preset === "minimal") {
    return [
      ...sharedActions,
      ...openCodeActions.filter((action) => action.path === ".opencode/opencode.json"),
      ...codexActions.filter((action) => action.path === ".codex/config.toml")
    ];
  }

  return [...sharedActions, ...openCodeActions, ...codexActions];
}

function packsForPreset(preset: InitPreset): PackName[] {
  if (preset === "minimal") {
    return [];
  }

  if (preset === "recommended") {
    return ["superpowers", "understand-anything"];
  }

  return ["hallmark", "taste-skill", "superpowers", "ecc", "understand-anything"];
}

function targetToTargets(target: ActiveTarget): TargetName[] {
  return target === "both" ? ["opencode", "codex"] : [target];
}

function targetToWritePolicy(target: ActiveTarget) {
  return {
    opencode: target === "opencode" || target === "both",
    codex: target === "codex" || target === "both"
  };
}

function dedupeActions(actions: WriteAction[]): WriteAction[] {
  const byPath = new Map<string, WriteAction>();

  for (const action of actions) {
    byPath.set(action.path, action);
  }

  return [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function inferPackForAction(path: string): string {
  if (path === "AGENTS.md") {
    return "target-shared";
  }

  if (path.startsWith(".codex/")) {
    return "target-codex";
  }

  if (path.startsWith(".opencode/")) {
    return "target-opencode";
  }

  if (path.startsWith(".agents/skills/")) {
    const [, , skillName] = path.split("/");
    return `skill-${skillName}`;
  }

  return "new-project";
}
