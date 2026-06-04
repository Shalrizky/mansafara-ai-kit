import fs from "fs-extra";
import { dirname } from "node:path";

/**
 * Recursively remove empty directories up to a given limit (e.g. up to `.agents/skills`).
 * Prevents deleting root project directories.
 */
export async function removeEmptyParentDirs(startDir: string, stopDirs: string[]): Promise<void> {
  let currentDir = startDir;

  while (true) {
    if (!await fs.pathExists(currentDir)) {
      break; // Doesn't exist, move up
    }

    // Stop if we hit a boundary directory
    if (stopDirs.some((stopDir) => currentDir === stopDir)) {
      break;
    }

    try {
      const contents = await fs.readdir(currentDir);
      if (contents.length > 0) {
        break; // Directory is not empty, stop traversing up
      }

      await fs.remove(currentDir);
      currentDir = dirname(currentDir);
    } catch {
      break; // Error reading/deleting, stop
    }
  }
}
