import { createCodexActions } from "../adapters/codex.js";
import { createOpenCodeActions } from "../adapters/opencode.js";
import { createSharedActions, type AdapterOptions } from "../adapters/shared.js";
import type { ProjectAudit } from "../audit/detect-project.js";
import type { AuditRecommendation } from "../audit/recommend.js";
import { type ActiveTarget, type AiStackConfig } from "../core/config.js";
import { readProjectLockfile, serializeLockfile, upsertManagedFile } from "../core/lockfile.js";
import { resolvePack } from "../core/registry.js";
import { createPackInstallActions } from "../core/pack-installer.js";
import { previewWriteActions, type WriteAction, type WritePreview } from "../core/writer.js";
import { createCapabilityGraph, type CapabilityNode } from "./capability-graph.js";
import { resolveCapabilityConflicts } from "./conflict-resolver.js";
import { createAuditSkillActions } from "./generated-skill.js";
import { compilePolicy, type CompiledPolicy } from "./policy-compiler.js";

export type HybridCompositionInput = {
  audit: ProjectAudit;
  recommendation: AuditRecommendation;
  config: AiStackConfig;
  cwd: string;
};

export type HybridCompositionPlan = {
  capabilities: CapabilityNode[];
  policy: CompiledPolicy;
  actions: WriteAction[];
  previews: WritePreview[];
};

export async function createHybridCompositionPlan(input: HybridCompositionInput): Promise<HybridCompositionPlan> {
  const capabilities = resolveCapabilityConflicts(createCapabilityGraph(input.recommendation.recommendations, input.config));
  const policy = compilePolicy(capabilities);
  
  const configuredPackActions = await createConfiguredPackActions(input.config, input.cwd);

  const generatedActions = dedupeActions([
    ...createTargetActions(input.config),
    ...createAuditSkillActions(input.recommendation.recommendations),
    ...configuredPackActions
  ]);
  const lockfile = await readProjectLockfile(input.cwd);
  const nextLockfile = generatedActions.reduce(
    (current, action) =>
      upsertManagedFile(current, { path: action.path, pack: inferPackForAction(action.path), scope: "project" }, action.content),
    lockfile
  );
  const actions = dedupeActions([
    { path: "ai-stack.lock.json", content: serializeLockfile(nextLockfile), description: "Mansafara project lockfile" },
    ...generatedActions
  ]);

  return {
    capabilities,
    policy,
    actions,
    previews: await previewWriteActions(input.cwd, actions)
  };
}

function createTargetActions(config: AiStackConfig): WriteAction[] {
  const target = normalizeActiveTarget(config.activeTarget);
  const adapterOptions: AdapterOptions = { scope: config.scope, target };

  return [
    ...createSharedActions(adapterOptions),
    ...(target === "opencode" || target === "both" ? createOpenCodeActions(adapterOptions) : []),
    ...(target === "codex" || target === "both" ? createCodexActions(adapterOptions) : [])
  ];
}

async function createConfiguredPackActions(config: AiStackConfig, cwd: string): Promise<WriteAction[]> {
  const actions: WriteAction[] = [];
  const target = config.activeTarget;
  const packs = Object.entries(config.packs)
    .filter(([, packConfig]) => packConfig.enabled && packConfig.scope === "project")
    .map(([packName]) => resolvePack(packName));

  for (const pack of packs) {
    const packActions = await createPackInstallActions(pack, { target, scope: "project", cwd });
    actions.push(...packActions);
  }

  return actions;
}

function normalizeActiveTarget(target: ActiveTarget): AdapterOptions["target"] {
  return target;
}

function dedupeActions(actions: WriteAction[]): WriteAction[] {
  const byPath = new Map<string, WriteAction>();

  for (const action of actions) {
    byPath.set(action.path, action);
  }

  return [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function inferPackForAction(path: string): string {
  if (path.startsWith(".opencode/") || path === "opencode.jsonc") {
    return "target-opencode";
  }

  if (path.startsWith(".codex/")) {
    return "target-codex";
  }

  if (path.startsWith(".agents/skills/")) {
    const [, , skillName] = path.split("/");
    return `skill-${skillName}`;
  }

  if (path === "AGENTS.md") {
    return "target-shared";
  }

  return "audit-composer";
}
