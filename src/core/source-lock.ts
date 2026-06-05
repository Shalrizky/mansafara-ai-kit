import sourceLock from "../source-lock.json" with { type: "json" };

export type SourceLock = typeof sourceLock;

export function getSourceLock(): SourceLock {
  return sourceLock;
}

