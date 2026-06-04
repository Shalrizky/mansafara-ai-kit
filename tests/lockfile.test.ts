import { describe, expect, it } from "vitest";
import {
  checksumContent,
  createEmptyLockfile,
  removePackManagedFiles,
  serializeLockfile,
  upsertManagedFile
} from "../src/core/lockfile.js";

describe("lockfile", () => {
  it("checksums content", () => {
    expect(checksumContent("hello")).toMatch(/^sha256-[a-f0-9]{64}$/);
  });

  it("upserts and sorts managed files", () => {
    const lockfile = createEmptyLockfile();
    const withB = upsertManagedFile(lockfile, { path: "b.md", pack: "base", scope: "project" }, "b");
    const withA = upsertManagedFile(withB, { path: "a.md", pack: "base", scope: "project" }, "a");

    expect(withA.managedFiles.map((entry) => entry.path)).toEqual(["a.md", "b.md"]);
  });

  it("removes only one pack's managed files", () => {
    const lockfile = createEmptyLockfile();
    const first = upsertManagedFile(lockfile, { path: "a.md", pack: "base", scope: "project" }, "a");
    const second = upsertManagedFile(first, { path: "b.md", pack: "other", scope: "project" }, "b");

    expect(removePackManagedFiles(second, "base").managedFiles).toHaveLength(1);
    expect(removePackManagedFiles(second, "base").managedFiles[0]?.path).toBe("b.md");
  });

  it("serializes with a trailing newline", () => {
    expect(serializeLockfile(createEmptyLockfile())).toMatch(/\n$/);
  });
});
