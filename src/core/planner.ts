import { serializeLockfile, upsertManagedFile, type AiStackLockfile } from "./lockfile.js";
import type { WriteAction, WritePreview } from "./writer.js";

export type ManagedActionPlan = {
  actions: WriteAction[];
  previews: WritePreview[];
};

export function createLockfileAction(lockfile: AiStackLockfile, actions: WriteAction[], pack = "planner"): WriteAction {
  const nextLockfile = actions.reduce(
    (current, action) => upsertManagedFile(current, { path: action.path, pack, scope: "project" }, action.content),
    lockfile
  );

  return {
    path: "ai-stack.lock.json",
    content: serializeLockfile(nextLockfile),
    description: "Mansafara project lockfile"
  };
}
