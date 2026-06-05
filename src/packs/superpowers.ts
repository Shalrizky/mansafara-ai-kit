import type { Operation, MansaTarget } from "../core/types.js";
import { fetchSource, readSkillsFromSource, SourceFetchError } from "../core/source-fetch.js";
import { getSourceLock } from "../core/source-lock.js";
import { buildOpenCodeJsonContent } from "../adapters/opencode.js";

const FALLBACK_SKILLS = [
  "brainstorming",
  "dispatching-parallel-agents",
  "executing-plans",
  "finishing-a-development-branch",
  "receiving-code-review",
  "requesting-code-review",
  "subagent-driven-development",
  "systematic-debugging",
  "test-driven-development",
  "using-git-worktrees",
  "using-superpowers",
  "verification-before-completion",
  "writing-plans",
  "writing-skills"
] as const;

export const SUPERPOWERS_PLUGIN_SPEC = "superpowers@git+https://github.com/obra/superpowers.git";

export type SuperpowersOptions = {
  targets?: MansaTarget[];
};

export async function createSuperpowersOperations(rootDir: string, options: SuperpowersOptions = {}): Promise<Operation[]> {
  const lock = getSourceLock();
  const source = lock.superpowers;
  const targets = options.targets ?? ["opencode", "codex"];

  let operations: Operation[];
  try {
    const fetched = await fetchSource(rootDir, {
      repo: source.repo,
      ref: source.ref,
      verifyPath: source.sourcePath
    });

    const skills = await readSkillsFromSource(fetched.cacheDir, source.sourcePath);
    operations = [];

    for (const skill of skills) {
      for (const file of skill.files) {
        operations.push({
          type: "writeFile",
          path: `.agents/skills/${skill.skillName}/${file.path}`,
          content: file.content,
          owner: { kind: "pack", pack: "superpowers" },
          managed: "file",
          description: `Superpowers skill: ${skill.skillName}/${file.path}`
        });
      }
    }

    if (operations.length === 0) {
      throw new SourceFetchError("No skills found in fetched Superpowers source.");
    }
  } catch (error) {
    if (error instanceof SourceFetchError) {
      operations = createFallbackOperations(error.message);
    } else {
      throw error;
    }
  }

  // Per upstream README: install for OpenCode = add plugin entry to opencode.json
  // (OpenCode then auto-installs via Bun at startup).
  if (targets.includes("opencode")) {
    operations.push({
      type: "writeFile",
      path: "opencode.json",
      content: buildOpenCodeJsonContent([SUPERPOWERS_PLUGIN_SPEC]),
      owner: { kind: "target", target: "opencode" },
      managed: "file",
      description: "OpenCode config with Superpowers plugin entry"
    });
  }

  return operations;
}

export function createSuperpowersOperationsSync(options: SuperpowersOptions = {}): Operation[] {
  const targets = options.targets ?? ["opencode", "codex"];
  const operations: Operation[] = FALLBACK_SKILLS.map((skill) => ({
    type: "writeFile",
    path: `.agents/skills/${skill}/SKILL.md`,
    content: createFallbackSkill(skill),
    owner: { kind: "pack", pack: "superpowers" },
    managed: "file",
    description: `Superpowers skill: ${skill}`
  }));

  if (targets.includes("opencode")) {
    operations.push({
      type: "writeFile",
      path: "opencode.json",
      content: buildOpenCodeJsonContent([SUPERPOWERS_PLUGIN_SPEC]),
      owner: { kind: "target", target: "opencode" },
      managed: "file",
      description: "OpenCode config with Superpowers plugin entry"
    });
  }

  return operations;
}

export function superpowersSkillNames(): string[] {
  return [...FALLBACK_SKILLS];
}

function createFallbackOperations(reason: string): Operation[] {
  const ops = FALLBACK_SKILLS.map((skill): Operation => ({
    type: "writeFile",
    path: `.agents/skills/${skill}/SKILL.md`,
    content: createFallbackSkill(skill, reason),
    owner: { kind: "pack", pack: "superpowers" },
    managed: "file",
    description: `Superpowers skill: ${skill} (offline fallback)`
  }));
  return ops;
}

function createFallbackSkill(name: string, reason?: string): string {
  const note = reason ? `\n<!-- Source fetch failed: ${reason}. Run \`mansa add superpowers --refresh\` to update from upstream. -->\n` : "";
  return `---\nname: ${name}\ndescription: Use the ${name} Superpowers workflow from obra/superpowers.\n---\n${note}\n# ${title(name)}\n\nSource: https://github.com/obra/superpowers/tree/main/skills/${name}\n\nUse this workflow when the task matches the skill name. Keep planning, execution, and verification explicit.\n`;
}

function title(name: string): string {
  return name.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join(" ");
}
