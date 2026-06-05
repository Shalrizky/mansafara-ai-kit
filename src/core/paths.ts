import { resolve } from "node:path";

export function resolveInsideRoot(rootDir: string, relativePath: string): string {
  if (relativePath.trim() === "" || relativePath.startsWith("~")) {
    throw new Error(`Refusing unsafe project path: ${relativePath}`);
  }

  const normalized = relativePath.replaceAll("\\", "/");
  if (normalized.split("/").includes("..")) {
    throw new Error(`Refusing path traversal outside project root: ${relativePath}`);
  }

  const root = resolve(rootDir);
  const target = resolve(root, normalized);
  const isInsideRoot = target === root || target.startsWith(`${root}\\`) || target.startsWith(`${root}/`);

  if (!isInsideRoot) {
    throw new Error(`Refusing to access outside project root: ${relativePath}`);
  }

  return target;
}

export function selectTargets(target: "opencode" | "codex" | "both"): Array<"opencode" | "codex"> {
  return target === "both" ? ["opencode", "codex"] : [target];
}

