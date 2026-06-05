import type { Operation, MansaTarget } from "../core/types.js";
import { fetchSource, readSingleSkillFromSource, SourceFetchError } from "../core/source-fetch.js";
import { getSourceLock } from "../core/source-lock.js";

export type HallmarkOptions = {
  targets?: MansaTarget[];
};

export async function createHallmarkOperations(rootDir: string, options: HallmarkOptions = {}): Promise<Operation[]> {
  const lock = getSourceLock();
  const source = lock.hallmark;
  void options;

  let operations: Operation[];
  try {
    const fetched = await fetchSource(rootDir, {
      repo: source.repo,
      ref: source.ref,
      verifyPath: source.sourcePath
    });

    const files = await readSingleSkillFromSource(fetched.cacheDir, source.sourcePath);
    operations = files.map((file) => ({
      type: "writeFile",
      path: `.agents/skills/hallmark/${file.path}`,
      content: file.content,
      owner: { kind: "pack", pack: "hallmark" },
      managed: "file",
      description: `Hallmark skill: ${file.path}`
    }));

    if (operations.length === 0) {
      throw new SourceFetchError("No files found in fetched Hallmark source.");
    }
  } catch (error) {
    if (error instanceof SourceFetchError) {
      operations = createFallbackOperations(error.message);
    } else {
      throw error;
    }
  }

  // Hallmark is a SHARED skill installed from source into .agents/skills/hallmark/.
  // Both OpenCode and Codex read it from there. We deliberately do NOT run
  // `npx skills add` — that writes to tool-specific dirs and breaks the
  // single-shared-source model (and hangs/fails on Windows).
  return operations;
}

export function createHallmarkOperationsSync(): Operation[] {
  return createFallbackOperations();
}

function createFallbackOperations(reason?: string): Operation[] {
  const note = reason ? `\n<!-- Source fetch failed: ${reason}. Run \`mansa add hallmark --refresh\` to update from upstream. -->\n` : "";
  return [
    {
      type: "writeFile",
      path: ".agents/skills/hallmark/SKILL.md",
      content: `---\nname: hallmark\ndescription: Apply Hallmark UI quality review and anti-slop design standards.\n---\n${note}\n# Hallmark\n\nSource: https://github.com/nutlope/hallmark\n\nUse this skill for frontend, UI, visual design, redesign, and design review work. Inspect real context first, then apply Hallmark quality gates without generating generic layouts.\n`,
      owner: { kind: "pack", pack: "hallmark" },
      managed: "file",
      description: "Hallmark shared skill"
    },
    {
      type: "writeFile",
      path: ".agents/skills/hallmark/references/source.md",
      content: "# Hallmark Source\n\nUpstream: https://github.com/nutlope/hallmark\nMode: shared-agents-ug-skill\n",
      owner: { kind: "pack", pack: "hallmark" },
      managed: "file",
      description: "Hallmark reference metadata"
    }
  ];
}
