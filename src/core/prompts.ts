import * as p from "@clack/prompts";
import type { MansaPackId, MansaTargetSelection, TokenReducerId } from "./types.js";

export type ReducerScope = "global" | "project" | "both";

export type InitSelections = {
  target: MansaTargetSelection;
  packs: MansaPackId[];
  tokenReducers: TokenReducerId[];
};

function cancelled<T>(value: T | symbol): value is symbol {
  return p.isCancel(value);
}

export async function promptTokenReducers(initial: TokenReducerId[] = []): Promise<TokenReducerId[] | null> {
  const value = await p.select({
    message: "Do you want token reduction setup?",
    options: [
      { value: "rtk", label: "RTK only", hint: "Rust Token Killer" },
      { value: "caveman", label: "Caveman only", hint: "Per-agent token reducer" },
      { value: "both", label: "RTK + Caveman" },
      { value: "skip", label: "Skip / Next", hint: "Continue without token reducers" }
    ],
    initialValue: "skip"
  });
  if (cancelled(value)) return null;
  if (value === "skip") return [];
  if (value === "both") return ["rtk", "caveman"];
  return [value as TokenReducerId];
}

export async function promptReducerScope(name: string): Promise<ReducerScope | null> {
  const value = await p.select({
    message: `Where should ${name} be configured?`,
    options: [
      { value: "project", label: "Project only" },
      { value: "global", label: "Global only" },
      { value: "both", label: "Both global and project" }
    ],
    initialValue: "project"
  });
  if (cancelled(value)) return null;
  return value as ReducerScope;
}

export function scopeToArray(scope: ReducerScope): Array<"global" | "project"> {
  if (scope === "both") return ["global", "project"];
  return [scope];
}

export async function promptTarget(initial: MansaTargetSelection = "both"): Promise<MansaTargetSelection | null> {
  const value = await p.select({
    message: "Select AI tools for this project",
    options: [
      { value: "both", label: "OpenCode and Codex" },
      { value: "opencode", label: "OpenCode" },
      { value: "codex", label: "Codex" }
    ],
    initialValue: initial
  });
  if (cancelled(value)) return null;
  return value as MansaTargetSelection;
}

export async function promptPacks(initial: MansaPackId[] = ["superpowers", "hallmark"]): Promise<MansaPackId[] | null> {
  const value = await p.multiselect({
    message: "Select project packs",
    options: [
      { value: "superpowers", label: "Superpowers", hint: "obra/superpowers shared skills" },
      { value: "hallmark", label: "Hallmark", hint: "nutlope/hallmark UI quality skill" }
    ],
    initialValues: initial,
    required: false
  });
  if (cancelled(value)) return null;
  return value as MansaPackId[];
}

export type ExistingAction = "continue" | "validate" | "skip-reducers" | "cancel";

export async function promptExistingSetup(): Promise<ExistingAction | null> {
  const value = await p.select({
    message: "Existing Mansafara setup found. What do you want to do?",
    options: [
      { value: "continue", label: "Continue and update setup" },
      { value: "skip-reducers", label: "Skip token reducers and continue to project setup" },
      { value: "validate", label: "Validate only (run doctor)" },
      { value: "cancel", label: "Cancel" }
    ],
    initialValue: "continue"
  });
  if (cancelled(value)) return null;
  return value as ExistingAction;
}

export async function confirmNativeCommand(command: string): Promise<boolean> {
  const value = await p.confirm({
    message: `Mansafara will run:\n  ${command}\nContinue?`,
    initialValue: true
  });
  if (cancelled(value)) return false;
  return value;
}

export type ConflictChoice = "skip" | "backup-replace" | "cancel";

export async function promptConflict(path: string): Promise<ConflictChoice> {
  const value = await p.select({
    message: `Unmanaged file already exists: ${path}`,
    options: [
      { value: "skip", label: "Skip this file (keep yours)" },
      { value: "backup-replace", label: "Backup and replace" },
      { value: "cancel", label: "Cancel setup" }
    ],
    initialValue: "skip"
  });
  if (cancelled(value)) return "cancel";
  return value as ConflictChoice;
}

export type RtkMissingChoice = "install" | "skip" | "cancel";

export async function promptRtkInstall(cargoFound: boolean): Promise<RtkMissingChoice> {
  if (!cargoFound) {
    const value = await p.select({
      message: "RTK requires Cargo, which was not found.",
      options: [
        { value: "skip", label: "Skip RTK and continue" },
        { value: "cancel", label: "Cancel setup" }
      ],
      initialValue: "skip"
    });
    if (cancelled(value)) return "cancel";
    return value as RtkMissingChoice;
  }

  const value = await p.select({
    message: "RTK is not installed. Install via cargo install --git https://github.com/rtk-ai/rtk?",
    options: [
      { value: "install", label: "Install RTK" },
      { value: "skip", label: "Skip RTK and continue" },
      { value: "cancel", label: "Cancel setup" }
    ],
    initialValue: "install"
  });
  if (cancelled(value)) return "cancel";
  return value as RtkMissingChoice;
}

export type NativeFailureChoice = "retry" | "skip" | "cancel";

export async function promptNativeFailure(command: string, message: string): Promise<NativeFailureChoice> {
  const tail = message.split("\n").slice(-3).join("\n");
  const value = await p.select({
    message: `Native installer failed:\n  ${command}\n${tail}`,
    options: [
      { value: "skip", label: "Skip this installer and continue with Mansafara file writes" },
      { value: "retry", label: "Retry" },
      { value: "cancel", label: "Cancel everything (rollback)" }
    ],
    initialValue: "skip"
  });
  if (cancelled(value)) return "cancel";
  return value as NativeFailureChoice;
}
