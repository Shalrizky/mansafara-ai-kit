import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createAddPlan } from "../src/commands/add.js";
import { createDocsCheckPlan, createDocsUpdatePlan } from "../src/commands/docs.js";
import { createRemovePlan } from "../src/commands/remove.js";
import { createSwitchPlan } from "../src/commands/switch.js";
import { createSyncPlan } from "../src/commands/sync.js";
import { createTargetAddPlan } from "../src/commands/target.js";

let rootDir: string;

beforeEach(async () => {
  rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-commands-"));
});

afterEach(async () => {
  await fs.remove(rootDir);
});

describe("phase 5 commands", () => {
  it("previews project pack add without writing", async () => {
    const plan = await createAddPlan(["hallmark"], { scope: "project", dryRun: true }, rootDir);
    const paths = plan.previews.map((preview) => preview.path);

    expect(paths).toContain("ai-stack.config.json");
    expect(paths).toContain("ai-stack.lock.json");
    expect(paths).toContain(".agents/skills/hallmark/SKILL.md");
    expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(false);
  });

  it("keeps global RTK add preview-only", async () => {
    const plan = await createAddPlan(["rtk"], { scope: "global", dryRun: true }, rootDir);

    expect(plan.globalPreviewOnly).toBe(true);
    expect(plan.actions).toHaveLength(0);
  });

  it("previews remove as config and lockfile updates only", async () => {
    const plan = await createRemovePlan(["hallmark"], rootDir);

    expect(plan.removedFiles).toBe(false);
    expect(plan.previews.map((preview) => preview.path)).toEqual(["ai-stack.config.json", "ai-stack.lock.json"]);
  });
});

describe("phase 6 commands", () => {
  it("target add codex previews Codex adapter files", async () => {
    const plan = await createTargetAddPlan("codex", rootDir);
    const paths = plan.previews.map((preview) => preview.path);

    expect(paths).toContain(".codex/config.toml");
    expect(paths).toContain(".codex/rules/default.rules");
  });

  it("switch codex previews only config update", async () => {
    const plan = await createSwitchPlan("codex", rootDir);

    expect(plan.previews.map((preview) => preview.path)).toEqual(["ai-stack.config.json"]);
  });
});

describe("phase 9.5 preview commands", () => {
  it("previews docs update without writes", () => {
    const plan = createDocsUpdatePlan();

    expect(plan.previewOnly).toBe(true);
    expect(plan.actions.join(" ")).toContain("Phase 10");
  });

  it("previews docs check coverage without writes", () => {
    const plan = createDocsCheckPlan();

    expect(plan.previewOnly).toBe(true);
    expect(plan.requiredCommands).toContain("docs");
    expect(plan.requiredPacks).toContain("understand-anything");
  });

  it("previews sync without writes", () => {
    const plan = createSyncPlan();

    expect(plan.previewOnly).toBe(true);
    expect(plan.actions.join(" ")).toContain("without writing files");
  });
});
