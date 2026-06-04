import fs from "fs-extra";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createAddPlan, resolveConsentedInstallSteps, shouldAbortProjectAddWithoutTarget } from "../src/commands/add.js";
import { createDocsCheckPlan } from "../src/commands/docs.js";
import { createRemovePlan } from "../src/commands/remove.js";
import { createSwitchPlan } from "../src/commands/switch.js";
import { createSyncActions } from "../src/commands/sync.js";
import { createTargetAddPlan } from "../src/commands/target.js";
import { resolvePack } from "../src/core/registry.js";

let rootDir: string;

beforeEach(async () => {
  rootDir = await fs.mkdtemp(join(tmpdir(), "mansafara-commands-"));
});

afterEach(async () => {
  await fs.remove(rootDir);
});

describe("add and remove commands", () => {
  it("previews project pack add without writing", async () => {
    const plan = await createAddPlan(["hallmark"], { scope: "project", dryRun: true }, rootDir);
    const paths = plan.previews.map((preview) => preview.path);

    expect(paths).toContain("ai-stack.config.json");
    expect(paths).toContain("ai-stack.lock.json");
    expect(paths).toContain("AGENTS.md");
    expect(paths).not.toContain(".agents/skills/hallmark/SKILL.md");
    expect(await fs.pathExists(join(rootDir, "ai-stack.config.json"))).toBe(false);
  });

  it("keeps RTK add source-first and does not assume both targets", async () => {
    const plan = await createAddPlan(["rtk"], { scope: "project", dryRun: true }, rootDir);
    const paths = plan.previews.map((preview) => preview.path);

    expect(paths).toContain("AGENTS.md");
    expect(paths).not.toContain(".agents/skills/rtk-token-optimizer/SKILL.md");
    expect(paths).not.toContain(".opencode/agents/engineer.md");
    expect(paths).not.toContain(".codex/agents/engineer.toml");
  });

  it("only previews the requested target when add receives --target", async () => {
    const plan = await createAddPlan(["rtk"], { scope: "project", target: "codex", dryRun: true }, rootDir);
    const paths = plan.previews.map((preview) => preview.path);

    expect(paths).toContain(".codex/agents/engineer.toml");
    expect(paths).not.toContain(".opencode/agents/engineer.md");
  });

  it("keeps global RTK add preview-only", async () => {
    const plan = await createAddPlan(["rtk"], { scope: "global", dryRun: true }, rootDir);

    expect(plan.globalPreviewOnly).toBe(true);
    expect(plan.actions).toHaveLength(0);
  });

  it("resolves upstream install steps only for consented targets", () => {
    expect(resolveConsentedInstallSteps(resolvePack("caveman"), { opencode: false, codex: false })).toHaveLength(0);
    expect(resolveConsentedInstallSteps(resolvePack("caveman"), { opencode: true, codex: false })).toHaveLength(1);

    const rtkSteps = resolveConsentedInstallSteps(resolvePack("rtk"), { opencode: false, codex: false });
    expect(rtkSteps).toHaveLength(1);
    expect(rtkSteps[0]?.method).toBe("binary-install");
  });

  it("aborts project pack add when target-dependent packs have no selected target", () => {
    expect(shouldAbortProjectAddWithoutTarget([resolvePack("caveman")], { opencode: false, codex: false })).toBe(true);
    expect(shouldAbortProjectAddWithoutTarget([resolvePack("hallmark")], { opencode: false, codex: false })).toBe(false);
    expect(shouldAbortProjectAddWithoutTarget([resolvePack("caveman")], { opencode: true, codex: false })).toBe(false);
  });

  it("remove plan lists files to delete", async () => {
    const plan = await createRemovePlan(["hallmark"], rootDir);

    expect(plan.previews.map((preview) => preview.path)).toEqual(["ai-stack.config.json", "ai-stack.lock.json"]);
  });
});

describe("target commands", () => {
  it("target add opencode previews config inside .opencode", async () => {
    const plan = await createTargetAddPlan("opencode", rootDir);
    const paths = plan.previews.map((preview) => preview.path);

    expect(paths).toContain(".opencode/opencode.json");
    expect(paths).not.toContain("opencode.json");
  });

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

describe("docs and sync commands", () => {
  it("docs check returns coverage info", async () => {
    const plan = await createDocsCheckPlan(rootDir);

    expect(plan.requiredCommands).toContain("docs");
    expect(plan.requiredPacks).toContain("understand-anything");
    expect(plan.missingPages.length).toBeGreaterThan(0);
  });

  it("sync creates actions from config", async () => {
    const actions = await createSyncActions(rootDir);

    expect(actions.length).toBeGreaterThan(0);
    expect(actions.map((a) => a.path)).toContain("ai-stack.lock.json");
  });
});
