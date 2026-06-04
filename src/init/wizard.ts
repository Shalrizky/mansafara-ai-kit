import * as p from "@clack/prompts";
import { existsSync } from "node:fs";
import { join } from "node:path";
import pc from "picocolors";

export type WizardResult = {
  scope: "global" | "project" | "both";
  target: "opencode" | "codex" | "both";
  projectMode: "existing" | "new";
  tokenSaving: "recommended" | "minimal" | "custom";
  optionalPacks: string[];
  riskyPolicy: "ask" | "disabled" | "auto";
  profile?: string;
};

type WizardStep = "scope" | "target" | "projectMode" | "profile" | "tokenSaving" | "optionalPacks" | "riskyPolicy" | "done";

const STEP_ORDER: WizardStep[] = ["scope", "target", "projectMode", "profile", "tokenSaving", "optionalPacks", "riskyPolicy", "done"];

/**
 * Interactive init wizard with back navigation.
 * Press Ctrl+C to cancel entirely, or choose "← Back" in any step to go back.
 */
export async function runInitWizard(cwd: string): Promise<WizardResult | null> {
  p.intro(pc.cyan("Mansafara AI Kit Setup"));

  const hasPackageJson = existsSync(join(cwd, "package.json"));

  // Partial result being built step by step
  const state: Partial<WizardResult> = {};
  let stepIndex = 0;

  while (stepIndex < STEP_ORDER.length) {
    const step = STEP_ORDER[stepIndex]!;

    // Skip profile step if not in new project mode
    if (step === "profile" && state.projectMode !== "new") {
      stepIndex++;
      continue;
    }

    if (state.scope === "global" && (step === "projectMode" || step === "profile")) {
      state.projectMode = "existing";
      stepIndex++;
      continue;
    }

    // Skip projectMode choice if no package.json (must be new)
    if (step === "projectMode" && state.scope !== "global" && !hasPackageJson) {
      state.projectMode = "new";
      p.log.info("No package.json found — using new project mode.");
      stepIndex++;
      continue;
    }

    if (step === "done") {
      break;
    }

    const result = await runStep(step, state, stepIndex > 0);

    if (result === "cancel") {
      p.cancel("Setup cancelled.");
      return null;
    }

    if (result === "back") {
      // Go back, skipping any auto-skipped steps
      stepIndex--;
      while (stepIndex > 0) {
        const prevStep = STEP_ORDER[stepIndex]!;
        if (prevStep === "profile" && state.projectMode !== "new") {
          stepIndex--;
          continue;
        }
        if (state.scope === "global" && (prevStep === "projectMode" || prevStep === "profile")) {
          stepIndex--;
          continue;
        }
        if (prevStep === "projectMode" && state.scope !== "global" && !hasPackageJson) {
          stepIndex--;
          continue;
        }
        break;
      }
      continue;
    }

    // Apply result
    applyStepResult(step, result, state);
    stepIndex++;
  }

  // Confirmation
  const confirmed = await p.confirm({
    message: "Apply this configuration?"
  });

  if (p.isCancel(confirmed) || !confirmed) {
    p.cancel("Setup cancelled.");
    return null;
  }

  p.outro(pc.green("Setup configured!"));

  state.scope ??= "both";
  state.target ??= "both";
  state.projectMode ??= "existing";
  state.tokenSaving ??= "custom";
  state.optionalPacks ??= [];
  state.riskyPolicy ??= "ask";

  return state as WizardResult;
}

async function runStep(
  step: WizardStep,
  state: Partial<WizardResult>,
  canGoBack: boolean
): Promise<any | "back" | "cancel"> {
  const backOption = canGoBack
    ? [{ value: "__back__" as const, label: pc.dim("← Back") }]
    : [];

  switch (step) {
    case "scope": {
      const result = await p.select({
        message: "Setup scope",
        options: [
          { value: "both" as const, label: "Global + current project", hint: "recommended" },
          { value: "global" as const, label: "Global only" },
          { value: "project" as const, label: "Project only" },
          ...backOption
        ]
      });
      if (p.isCancel(result)) return "cancel";
      if (result === "__back__") return "back";
      return result;
    }

    case "target": {
      const result = await p.select({
        message: "Target AI tools",
        options: [
          { value: "both" as const, label: "Both OpenCode + Codex", hint: "recommended" },
          { value: "opencode" as const, label: "OpenCode only" },
          { value: "codex" as const, label: "Codex only" },
          ...backOption
        ]
      });
      if (p.isCancel(result)) return "cancel";
      if (result === "__back__") return "back";
      return result;
    }

    case "projectMode": {
      const result = await p.select({
        message: "Project setup mode",
        options: [
          { value: "existing" as const, label: "Audit existing project", hint: "recommended — package.json detected" },
          { value: "new" as const, label: "Generate from profile (new project)" },
          ...backOption
        ]
      });
      if (p.isCancel(result)) return "cancel";
      if (result === "__back__") return "back";
      return result;
    }

    case "profile": {
      const result = await p.select({
        message: "Project type",
        options: [
          { value: "fullstack-webapp", label: "Fullstack web app" },
          { value: "company-profile", label: "Company profile / marketing site" },
          { value: "saas-dashboard", label: "SaaS dashboard" },
          { value: "backend-api", label: "Backend API" },
          { value: "mobile-app", label: "Mobile app" },
          { value: "package-library", label: "Package / library" },
          { value: "generic", label: "Generic" },
          ...backOption
        ]
      });
      if (p.isCancel(result)) return "cancel";
      if (result === "__back__") return "back";
      return result;
    }

    case "tokenSaving": {
      const result = await p.select({
        message: "Global token-saving setup",
        options: [
          { value: "recommended" as const, label: "Recommended: Caveman + RTK full global", hint: "recommended" },
          { value: "minimal" as const, label: "Minimal: install skills only, no auto rewrite" },
          { value: "custom" as const, label: "Custom" },
          ...backOption
        ]
      });
      if (p.isCancel(result)) return "cancel";
      if (result === "__back__") return "back";
      return result;
    }

    case "optionalPacks": {
      const result = await p.multiselect({
        message: "Optional packs (space to toggle, enter to confirm)",
        options: [
          { value: "superpowers", label: "Superpowers", hint: "planning + methodology" },
          { value: "hallmark", label: "Hallmark", hint: "UI quality + design review" },
          { value: "taste-skill", label: "Taste Skill", hint: "product taste + quality" },
          { value: "ecc", label: "ECC", hint: "execution control + collaboration" },
          { value: "understand-anything", label: "Understand Anything", hint: "research + audit helper" },
          { value: "codegraph", label: "CodeGraph", hint: "experimental, network risk" },
          ...(canGoBack ? [{ value: "__back__", label: pc.dim("← Back") }] : [])
        ],
        required: false
      });
      if (p.isCancel(result)) return "cancel";
      // If only __back__ is selected, treat as going back
      if (Array.isArray(result) && result.length === 1 && result[0] === "__back__") return "back";
      // Filter out __back__ from results
      const filtered = Array.isArray(result) ? result.filter((v) => v !== "__back__") : result;
      return filtered;
    }

    case "riskyPolicy": {
      const result = await p.select({
        message: "Risky executable integrations",
        options: [
          { value: "ask" as const, label: "Ask before enabling hooks/plugins", hint: "recommended" },
          { value: "disabled" as const, label: "Generate disabled" },
          { value: "auto" as const, label: "Enable automatically" },
          ...backOption
        ]
      });
      if (p.isCancel(result)) return "cancel";
      if (result === "__back__") return "back";
      return result;
    }

    default:
      return undefined;
  }
}

function applyStepResult(step: WizardStep, value: any, state: Partial<WizardResult>): void {
  switch (step) {
    case "scope":
      state.scope = value;
      break;
    case "target":
      state.target = value;
      break;
    case "projectMode":
      state.projectMode = value;
      break;
    case "profile":
      state.profile = value === "generic" ? undefined : value;
      break;
    case "tokenSaving":
      state.tokenSaving = value;
      break;
    case "optionalPacks":
      state.optionalPacks = value;
      break;
    case "riskyPolicy":
      state.riskyPolicy = value;
      break;
  }
}
