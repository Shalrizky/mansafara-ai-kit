import { describe, expect, it } from "vitest";
import { createManagedBlock, removeManagedBlock, upsertManagedBlock } from "../src/core/managed-block.js";

describe("managed blocks", () => {
  it("creates markdown markers", () => {
    expect(createManagedBlock("base", "hello", "markdown")).toBe(
      "<!-- mansafara:start base -->\nhello\n<!-- mansafara:end base -->"
    );
  });

  it("upserts idempotently", () => {
    const first = upsertManagedBlock("# Existing\n", "base", "hello", "markdown");
    const second = upsertManagedBlock(first, "base", "hello", "markdown");

    expect(second).toBe(first);
  });

  it("replaces only the targeted block", () => {
    const existing = [
      upsertManagedBlock("", "one", "first", "toml"),
      upsertManagedBlock("", "two", "second", "toml")
    ].join("\n");

    const updated = upsertManagedBlock(existing, "one", "updated", "toml");

    expect(updated).toContain("updated");
    expect(updated).toContain("second");
    expect(updated).not.toContain("first");
  });

  it("removes a known block", () => {
    const existing = upsertManagedBlock("# Existing\n", "base", "hello", "markdown");

    expect(removeManagedBlock(existing, "base", "markdown")).toBe("# Existing\n");
  });
});
