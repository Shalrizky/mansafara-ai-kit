import { detectProject, type ProjectAudit } from "../audit/detect-project.js";
import { readProjectConfig, type AiStackConfig } from "./config.js";
import { readProjectLockfile, type AiStackLockfile } from "./lockfile.js";

export type ProjectContext = {
  rootDir: string;
  audit: ProjectAudit;
  config: AiStackConfig;
  lockfile: AiStackLockfile;
};

export async function loadProjectContext(rootDir = process.cwd()): Promise<ProjectContext> {
  const [audit, config, lockfile] = await Promise.all([
    detectProject(rootDir),
    readProjectConfig(rootDir),
    readProjectLockfile(rootDir)
  ]);

  return { rootDir, audit, config, lockfile };
}
