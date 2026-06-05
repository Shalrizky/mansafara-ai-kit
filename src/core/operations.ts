import fs from "fs-extra";
import { dirname } from "node:path";
import { resolveInsideRoot } from "./paths.js";
import { sha256 } from "./hash.js";
import { buildLockfile, LOCK_FILE, readMansaLockfile, serializeMansaLockfile } from "./lockfile.js";
import { replaceManagedBlock } from "./managed-block.js";
import type { MansaConfig, Operation, OperationPlan, OperationPreview } from "./types.js";
import { CONFIG_FILE, serializeMansaConfig } from "./config.js";
import { executeNativeCommand, type NativeCommandRunner } from "./native.js";

export type FileChange = {
  action: "create" | "update" | "skip" | "delete";
  path: string;
  description?: string;
};

export type ApplyResult = {
  previews: OperationPreview[];
  written: string[];
  changes: FileChange[];
  backups: string[];
  nativeCommands: string[];
};

export type ApplyOptions = {
  runNativeCommands?: boolean;
  verbose?: boolean;
  force?: boolean;
  runner?: NativeCommandRunner;
  onProgress?: (message: string) => void;
  onChange?: (change: FileChange) => void;
  /** Resolve how to handle an unmanaged conflict. Returns the chosen action. */
  onConflict?: ((path: string) => Promise<ConflictResolution>) | undefined;
  /** Confirm before running a native command. Return false to skip it. */
  onApproveNative?: ((command: string, args: string[], description: string) => Promise<boolean>) | undefined;
  /** Notify when a native command starts (for spinners). */
  onNativeStart?: ((command: string, args: string[], description: string) => void) | undefined;
  /** Notify when a native command finishes ("ok" or "skipped"). */
  onNativeEnd?: ((command: string, args: string[], outcome: "ok" | "skipped") => void) | undefined;
  /** Resolve a native installer failure: retry, skip this step, or cancel. */
  onNativeFailure?: ((command: string, args: string[], message: string, attempt: number) => Promise<"retry" | "skip" | "cancel">) | undefined;
};

export type ConflictResolution = "skip" | "backup-replace" | "cancel";

export async function previewOperationPlan(rootDir: string, plan: OperationPlan): Promise<OperationPreview[]> {
  const previews: OperationPreview[] = [];

  for (const operation of plan.operations) {
    if (operation.type === "nativeCommand") {
      previews.push({ path: [operation.command, ...operation.args].join(" "), action: "native-command", description: operation.description });
      continue;
    }

    if (operation.type === "deleteFile") {
      previews.push({ path: operation.path, action: "delete", description: operation.description });
      continue;
    }

    const path = operation.path;
    const target = resolveInsideRoot(rootDir, path);
    const exists = await fs.pathExists(target);
    const plannedContent = operation.type === "writeFile"
      ? operation.content
      : replaceManagedBlock(exists ? await fs.readFile(target, "utf8") : "", operation.start, operation.end, operation.content);
    const current = exists ? await fs.readFile(target, "utf8") : null;

    previews.push({
      path,
      action: !exists ? "create" : current === plannedContent ? "unchanged" : "update",
      description: operation.description
    });
  }

  previews.push(
    { path: CONFIG_FILE, action: await previewStateFile(rootDir, CONFIG_FILE, serializeMansaConfig(plan.config)), description: "Mansafara project config" },
    { path: LOCK_FILE, action: "update", description: "Mansafara project lockfile" }
  );

  return previews;
}

export async function applyOperationPlan(rootDir: string, plan: OperationPlan, options: ApplyOptions = {}): Promise<ApplyResult> {
  const previews = await previewOperationPlan(rootDir, plan);
  const backups: Array<{ path: string; content: string | null }> = [];
  const backupPaths: string[] = [];
  const written: string[] = [];
  const changes: FileChange[] = [];
  const nativeCommands: string[] = [];
  const skipPaths = new Set<string>();

  const recordChange = (change: FileChange): void => {
    changes.push(change);
    options.onChange?.(change);
  };

  try {
    const resolution = await resolveUnmanagedConflicts(rootDir, plan.operations, options);
    for (const path of resolution.skip) skipPaths.add(path);
    for (const backup of resolution.backups) {
      backupPaths.push(backup);
      recordChange({ action: "create", path: backup, description: "backup created" });
    }

    // Phase 1: run native installers FIRST so upstream tools set up their own
    // files before Mansafara writes/tracks the shared project layout.
    // A native failure does NOT abort the whole transaction — Mansafara still
    // writes its tracked project files. The user gets a retry/skip/cancel
    // prompt when a native installer fails.
    if (options.runNativeCommands) {
      for (const operation of plan.operations) {
        if (operation.type !== "nativeCommand") continue;

        // Approve BEFORE showing any spinner/progress.
        if (options.onApproveNative) {
          const approved = await options.onApproveNative(operation.command, operation.args, operation.description);
          if (!approved) {
            options.onNativeEnd?.(operation.command, operation.args, "skipped");
            continue;
          }
        }

        const nativeOptions = {
          verbose: Boolean(options.verbose),
          force: Boolean(options.force),
          ...(options.runner ? { runner: options.runner } : {})
        };

        let attempt = 0;
        while (true) {
          attempt += 1;
          options.onNativeStart?.(operation.command, operation.args, operation.description);
          try {
            const result = await executeNativeCommand(rootDir, operation, nativeOptions);
            options.onNativeEnd?.(operation.command, operation.args, result.skipped ? "skipped" : "ok");
            if (!result.skipped) nativeCommands.push(result.summary);
            break;
          } catch (error) {
            options.onNativeEnd?.(operation.command, operation.args, "skipped");
            const message = error instanceof Error ? error.message : String(error);
            if (!options.onNativeFailure) {
              throw error;
            }
            const decision = await options.onNativeFailure(operation.command, operation.args, message, attempt);
            if (decision === "retry") continue;
            if (decision === "skip") break;
            // cancel -> abort whole transaction
            throw error;
          }
        }
      }
    }

    // Phase 2: write/patch Mansafara-managed files and record each change.
    for (const operation of plan.operations) {
      if (operation.type === "nativeCommand") continue;

      if (operation.type === "deleteFile") {
        await deleteLockedFile(rootDir, operation.path, operation.expectedSha256);
        written.push(operation.path);
        recordChange({ action: "delete", path: operation.path, description: operation.description });
        continue;
      }

      const path = operation.path;
      if (skipPaths.has(path)) {
        recordChange({ action: "skip", path, description: "user chose skip" });
        continue;
      }

      const target = resolveInsideRoot(rootDir, path);
      const before = await readOptional(target);
      backups.push({ path, content: before });

      let content: string;
      if (operation.type === "patchManagedBlock") {
        content = replaceManagedBlock(before ?? "", operation.start, operation.end, operation.content);
      } else if (path === "opencode.json" && before !== null) {
        // PLAN §11.2: merge opencode.json — preserve user keys, merge plugin array
        content = mergeOpenCodeJson(before, operation.content);
      } else {
        content = operation.content;
      }

      if (before === content) {
        recordChange({ action: "skip", path, description: "unchanged" });
        continue;
      }

      await fs.ensureDir(dirname(target));
      await fs.writeFile(target, content, "utf8");
      written.push(path);
      recordChange({
        action: before === null ? "create" : "update",
        path,
        description: operation.description
      });
    }

    await writeStateLast(rootDir, plan.config, plan.operations, plan.scope, backups, written, recordChange);
    return { previews, written, changes, backups: backupPaths, nativeCommands };
  } catch (error) {
    await rollback(rootDir, backups);
    throw error;
  }
}

/**
 * Merge planned opencode.json with existing user content.
 * PLAN §11.2 patch rules:
 * 1. Parse JSON.
 * 2. Preserve user keys.
 * 3. Preserve existing plugin entries.
 * 4. Add new plugins only if missing.
 * 5. Do not sort destructively.
 * 6. If JSON is invalid, back up and fail with an actionable message.
 */
function mergeOpenCodeJson(existingContent: string, plannedContent: string): string {
  let existing: Record<string, unknown>;
  try {
    existing = JSON.parse(existingContent);
  } catch {
    throw new Error("opencode.json is invalid JSON. Back it up and fix it before running Mansafara.");
  }

  const planned = JSON.parse(plannedContent) as Record<string, unknown>;

  // Merge plugin array: preserve existing, add new entries only
  const existingPlugins = Array.isArray(existing.plugin) ? existing.plugin as string[] : [];
  const plannedPlugins = Array.isArray(planned.plugin) ? planned.plugin as string[] : [];
  const mergedPlugins = [...existingPlugins];
  for (const entry of plannedPlugins) {
    if (!mergedPlugins.includes(entry)) {
      mergedPlugins.push(entry);
    }
  }

  // Preserve all user keys, overlay only managed keys
  const merged: Record<string, unknown> = { ...existing, plugin: mergedPlugins };

  // Add $schema if missing
  if (!merged.$schema && planned.$schema) {
    merged.$schema = planned.$schema;
  }

  return `${JSON.stringify(merged, null, 2)}\n`;
}

export async function migrateLegacyState(rootDir: string): Promise<string[]> {
  const written: string[] = [];
  const legacyConfig = resolveInsideRoot(rootDir, "ai-stack.config.json");
  const legacyLock = resolveInsideRoot(rootDir, "ai-stack.lock.json");
  const backupDir = resolveInsideRoot(rootDir, `.mansa/backups/${new Date().toISOString().replaceAll(":", "-")}`);

  if (await fs.pathExists(legacyConfig)) {
    await fs.ensureDir(backupDir);
    await fs.copy(legacyConfig, `${backupDir}/ai-stack.config.json`);
    written.push(".mansa/backups/ai-stack.config.json");
  }

  if (await fs.pathExists(legacyLock)) {
    await fs.ensureDir(backupDir);
    await fs.copy(legacyLock, `${backupDir}/ai-stack.lock.json`);
    written.push(".mansa/backups/ai-stack.lock.json");
  }

  return written;
}

async function resolveUnmanagedConflicts(
  rootDir: string,
  operations: Operation[],
  options: ApplyOptions
): Promise<{ skip: string[]; backups: string[] }> {
  const lockfile = await readMansaLockfile(rootDir);
  const owned = new Set<string>();
  for (const entry of lockfile ? [
    ...lockfile.targets.opencode.files,
    ...lockfile.targets.codex.files,
    ...(lockfile.packs.superpowers?.files ?? []),
    ...(lockfile.packs.hallmark?.files ?? [])
  ] : []) {
    owned.add(entry.path);
  }

  const skip: string[] = [];
  const backups: string[] = [];

  for (const operation of operations) {
    if (operation.type !== "writeFile") continue;
    const target = resolveInsideRoot(rootDir, operation.path);
    const exists = await fs.pathExists(target);
    if (!exists || owned.has(operation.path)) continue;
    if (operation.path === "opencode.json") continue; // merged separately

    const current = await fs.readFile(target, "utf8");
    if (current === operation.content) continue;

    if (!options.onConflict) {
      throw new Error(`Unmanaged conflict: ${operation.path}`);
    }

    const decision = await options.onConflict(operation.path);
    if (decision === "cancel") {
      throw new Error(`Setup cancelled by user at unmanaged conflict: ${operation.path}`);
    }
    if (decision === "skip") {
      skip.push(operation.path);
      continue;
    }
    if (decision === "backup-replace") {
      const backupPath = await createBackup(rootDir, operation.path, current);
      backups.push(backupPath);
    }
  }

  return { skip, backups };
}

async function createBackup(rootDir: string, relativePath: string, content: string): Promise<string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupRel = `.mansa/backups/${stamp}/${relativePath}`;
  const backupAbs = resolveInsideRoot(rootDir, backupRel);
  await fs.ensureDir(dirname(backupAbs));
  await fs.writeFile(backupAbs, content, "utf8");
  return backupRel;
}

async function deleteLockedFile(rootDir: string, path: string, expectedSha: string): Promise<void> {
  const target = resolveInsideRoot(rootDir, path);
  if (!(await fs.pathExists(target))) return;
  const current = await fs.readFile(target, "utf8");
  if (sha256(current) !== expectedSha) {
    throw new Error(`Refusing to delete changed managed file: ${path}`);
  }
  await fs.remove(target);
}

async function writeStateLast(
  rootDir: string,
  config: MansaConfig,
  operations: Operation[],
  scope: OperationPlan["scope"],
  backups: Array<{ path: string; content: string | null }>,
  written: string[],
  recordChange: (change: FileChange) => void
): Promise<void> {
  const stateWrites = [
    { path: CONFIG_FILE, content: serializeMansaConfig(config) },
    { path: LOCK_FILE, content: serializeMansaLockfile(buildLockfile(rootDir, operations, { rtkScope: scope?.rtk, cavemanScope: scope?.caveman })) }
  ];

  for (const stateWrite of stateWrites) {
    const target = resolveInsideRoot(rootDir, stateWrite.path);
    const before = await readOptional(target);
    backups.push({ path: stateWrite.path, content: before });
    if (before === stateWrite.content) {
      recordChange({ action: "skip", path: stateWrite.path, description: "unchanged" });
      continue;
    }
    await fs.ensureDir(dirname(target));
    await fs.writeFile(target, stateWrite.content, "utf8");
    written.push(stateWrite.path);
    recordChange({
      action: before === null ? "create" : "update",
      path: stateWrite.path,
      description: stateWrite.path === CONFIG_FILE ? "Mansafara project config" : "Mansafara project lockfile"
    });
  }
}

async function rollback(rootDir: string, backups: Array<{ path: string; content: string | null }>): Promise<void> {
  for (const backup of backups.reverse()) {
    const target = resolveInsideRoot(rootDir, backup.path);
    if (backup.content === null) {
      await fs.remove(target);
    } else {
      await fs.ensureDir(dirname(target));
      await fs.writeFile(target, backup.content, "utf8");
    }
  }
}

async function readOptional(path: string): Promise<string | null> {
  return (await fs.pathExists(path)) ? fs.readFile(path, "utf8") : null;
}

async function previewStateFile(rootDir: string, path: string, content: string): Promise<OperationPreview["action"]> {
  const target = resolveInsideRoot(rootDir, path);
  if (!(await fs.pathExists(target))) return "create";
  return (await fs.readFile(target, "utf8")) === content ? "unchanged" : "update";
}
