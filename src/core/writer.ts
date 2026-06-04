import fs from "fs-extra";
import { dirname, resolve } from "node:path";

export type WriteAction = {
  path: string;
  content: string;
  description?: string;
};

export type WritePreview = {
  path: string;
  action: "create" | "update" | "unchanged";
  description?: string;
};

export type WriteResult = WritePreview & {
  written: boolean;
};

export function resolveInsideRoot(rootDir: string, relativePath: string): string {
  const root = resolve(rootDir);
  const target = resolve(root, relativePath);
  const isInsideRoot = target === root || target.startsWith(`${root}\\`) || target.startsWith(`${root}/`);

  if (!isInsideRoot) {
    throw new Error(`Refusing to write outside project root: ${relativePath}`);
  }

  return target;
}

export async function previewWriteAction(rootDir: string, action: WriteAction): Promise<WritePreview> {
  const target = resolveInsideRoot(rootDir, action.path);
  const exists = await fs.pathExists(target);
  const current = exists ? await fs.readFile(target, "utf8") : null;
  const plannedAction = !exists ? "create" : current === action.content ? "unchanged" : "update";

  return {
    path: action.path,
    action: plannedAction,
    ...(action.description ? { description: action.description } : {})
  };
}

export async function previewWriteActions(rootDir: string, actions: WriteAction[]): Promise<WritePreview[]> {
  return Promise.all(actions.map((action) => previewWriteAction(rootDir, action)));
}

export async function writeAction(rootDir: string, action: WriteAction): Promise<WriteResult> {
  const preview = await previewWriteAction(rootDir, action);

  if (preview.action === "unchanged") {
    return { ...preview, written: false };
  }

  const target = resolveInsideRoot(rootDir, action.path);
  await fs.ensureDir(dirname(target));
  await fs.writeFile(target, action.content, "utf8");

  return { ...preview, written: true };
}

export async function writeActions(rootDir: string, actions: WriteAction[]): Promise<WriteResult[]> {
  const results: WriteResult[] = [];

  for (const action of actions) {
    results.push(await writeAction(rootDir, action));
  }

  return results;
}
