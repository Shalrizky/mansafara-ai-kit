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

export async function runInitWizard(cwd: string): Promise<WizardResult | null> {
  p.intro(pc.cyan("Mansafara AI Kit Setup"));

  const hasPackageJson = existsSync(join(cwd, "package.json"));
  const autoProjectMode = hasPackageJson ? "existing" : "new";

  const scope = await p.select({
    message: "Setup scope",
    options: [
      { value: "both" as const, label: "Global + current project", hint: "recommended" },
      { value: "global" as const, label: "Global only" },
      { value: "project" as const, label: "Project only" }
    ]
  });

  if (p.isCancel(scope)) {
    p.cancel("Setup cancelled.");
    return null;
  }

  const target = await p.select({
    message: "Target AI tools",
    options: [
      { value: "both" as const, label: "Both OpenCode + Codex", hint: "recommended" },
      { value: "opencode" as const, label: "OpenCode only" },
      { value: "codex" as const, label: "Codex only" }
    ]
  });

  if (p.isCancel(target)) {
    p.cancel("Setup cancelled.");
    return null;
  }

  let projectMode: "existing" | "new" = autoProjectMode;

  if (hasPackageJson) {
    const modeChoice = await p.select({
      message: "Project setup mode",
      options: [
        { value: "existing" as const, label: "Audit existing project", hint: "recommended — package.json detected" },
        { value: "new" as const, label: "Generate from profile (new project)" }
      ]
    });

    if (p.isCancel(modeChoice)) {
      p.cancel("Setup cancelled.");
      return null;
    }

    projectMode = modeChoice;
  } else {
    p.log.info("No package.json found — using new project mode.");
  }

  let profile: string | undefined;

  if (projectMode === "new") {
    const profileChoice = await p.select({
      message: "Project type",
      options: [
        { value: "fullstack-webapp", label: "Fullstack web app" },
        { value: "company-profile", label: "Company profile / marketing site" },
        { value: "saas-dashboard", label: "SaaS dashboard" },
        { value: "backend-api", label: "Backend API" },
        { value: "mobile-app", label: "Mobile app" },
        { value: "package-library", label: "Package / library" },
        { value: "generic", label: "Generic" }
      ]
    });

    if (p.isCancel(profileChoice)) {
      p.cancel("Setup cancelled.");
      return null;
    }

    profile = profileChoice === "generic" ? undefined : profileChoice;
  }

  const tokenSaving = await p.select({
    message: "Global token-saving setup",
    options: [
      { value: "recommended" as const, label: "Recommended: Caveman + RTK full global", hint: "recommended" },
      { value: "minimal" as const, label: "Minimal: install skills only, no auto rewrite" },
      { value: "custom" as const, label: "Custom" }
    ]
  });

  if (p.isCancel(tokenSaving)) {
    p.cancel("Setup cancelled.");
    return null;
  }

  const optionalPacks = await p.multiselect({
    message: "Optional packs (space to toggle)",
    options: [
      { value: "superpowers", label: "Superpowers", hint: "planning + methodology" },
      { value: "hallmark", label: "Hallmark", hint: "UI quality + design review" },
      { value: "taste-skill", label: "Taste Skill", hint: "product taste + quality" },
      { value: "ecc", label: "ECC", hint: "execution control + collaboration" },
      { value: "understand-anything", label: "Understand Anything", hint: "research + audit helper" },
      { value: "codegraph", label: "CodeGraph", hint: "experimental, network risk" }
    ],
    required: false
  });

  if (p.isCancel(optionalPacks)) {
    p.cancel("Setup cancelled.");
    return null;
  }

  const riskyPolicy = await p.select({
    message: "Risky executable integrations",
    options: [
      { value: "ask" as const, label: "Ask before enabling hooks/plugins", hint: "recommended" },
      { value: "disabled" as const, label: "Generate disabled" },
      { value: "auto" as const, label: "Enable automatically" }
    ]
  });

  if (p.isCancel(riskyPolicy)) {
    p.cancel("Setup cancelled.");
    return null;
  }

  p.outro(pc.green("Setup configured!"));

  return {
    scope,
    target,
    projectMode,
    tokenSaving,
    optionalPacks,
    riskyPolicy,
    ...(profile ? { profile } : {})
  };
}
