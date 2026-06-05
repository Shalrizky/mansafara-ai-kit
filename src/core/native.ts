import { execa } from "execa";
import { access } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { homedir } from "node:os";
import type { Operation } from "./types.js";

type NativeOperation = Extract<Operation, { type: "nativeCommand" }>;

export type NativeCommandResult = {
  exitCode: number;
  output: string;
};

export type NativeCommandRunner = (command: string, args: string[], options: { cwd: string }) => Promise<NativeCommandResult>;

export type ExecuteNativeOptions = {
  verbose: boolean;
  force: boolean;
  runner?: NativeCommandRunner;
  /** Optional approval gate. Returning false aborts this command. */
  onApprove?: ((command: string, args: string[], description: string) => Promise<boolean>) | undefined;
  /** Use stdio inheritance for interactive sub-CLIs (e.g., rtk init). */
  inheritStdio?: boolean | undefined;
};

export type ExecutedNativeCommand = {
  summary: string;
  skipped?: boolean;
};

export async function executeNativeCommand(
  rootDir: string,
  operation: NativeOperation,
  options: ExecuteNativeOptions
): Promise<ExecutedNativeCommand> {
  const runner = options.runner ?? runCommand;

  if (isRtkInstall(operation)) {
    return executeRtkInstall(rootDir, operation, options, runner);
  }

  if (isRtkInit(operation)) {
    await requireCommand(rootDir, runner, "rtk", ["gain"], "RTK init requires a valid Rust Token Killer binary. `rtk gain` failed.");
    if (options.onApprove && !(await options.onApprove(operation.command, operation.args, operation.description))) {
      return { summary: `skipped: ${renderCommand(operation.command, operation.args)}`, skipped: true };
    }
    await runChecked(rootDir, runner, operation.command, operation.args, options.verbose);
    return { summary: renderCommand(operation.command, operation.args) };
  }

  if (operation.command === "npx") {
    await requireCommand(rootDir, runner, "npx", ["--version"], "Native install requires npx.");
  }

  // Approve FIRST, then execute.
  if (options.onApprove && !(await options.onApprove(operation.command, operation.args, operation.description))) {
    return { summary: `skipped: ${renderCommand(operation.command, operation.args)}`, skipped: true };
  }

  await runChecked(rootDir, runner, operation.command, operation.args, options.verbose);
  return { summary: renderCommand(operation.command, operation.args) };
}

async function executeRtkInstall(
  rootDir: string,
  operation: NativeOperation,
  options: ExecuteNativeOptions,
  runner: NativeCommandRunner
): Promise<ExecutedNativeCommand> {
  const version = await runner("rtk", ["--version"], { cwd: rootDir });
  const gain = await runner("rtk", ["gain"], { cwd: rootDir });

  if (version.exitCode === 0 && gain.exitCode === 0) {
    if (options.verbose) printOutput("rtk gain", gain.output);
    return { summary: "rtk already installed and validated with rtk gain" };
  }

  if (version.exitCode === 0 && gain.exitCode !== 0 && !options.force) {
    throw new Error("An `rtk` binary exists, but `rtk gain` failed. Use --force only after confirming you want to reinstall RTK from rtk-ai/rtk.");
  }

  await requireCommand(rootDir, runner, "cargo", ["--version"], "RTK install requires Cargo. Install Rust/Cargo first, then rerun mansa init.");

  // Windows-specific: RTK compilation needs the MSVC linker (`link.exe`) or
  // the GNU toolchain. Detect this BEFORE running cargo so the user gets a
  // clear, actionable message instead of a 200-line build-script error.
  if (process.platform === "win32") {
    const linkerOk = await detectWindowsLinker();
    if (!linkerOk) {
      throw new Error([
        "RTK compilation requires a C++ linker on Windows.",
        "",
        "Install one of:",
        "  1) Visual Studio Build Tools (recommended):",
        "     winget install Microsoft.VisualStudio.2022.BuildTools --override \"--add Microsoft.VisualStudio.Workload.VCTools --includeRecommended\"",
        "",
        "  2) Or switch to the GNU toolchain (no MSVC needed):",
        "     rustup toolchain install stable-x86_64-pc-windows-gnu",
        "     rustup default stable-x86_64-pc-windows-gnu",
        "",
        "Then re-run mansa init."
      ].join("\n"));
    }
  }

  const args = options.force && !operation.args.includes("--force")
    ? [...operation.args, "--force"]
    : operation.args;

  if (options.onApprove && !(await options.onApprove(operation.command, args, operation.description))) {
    return { summary: `skipped: ${renderCommand(operation.command, args)}`, skipped: true };
  }

  await runChecked(rootDir, runner, operation.command, args, options.verbose);
  await requireCommand(rootDir, runner, "rtk", ["--version"], "RTK install finished, but `rtk --version` failed.");
  await requireCommand(rootDir, runner, "rtk", ["gain"], "RTK install finished, but `rtk gain` failed. This may be the wrong RTK package.");

  return { summary: renderCommand(operation.command, args) };
}

async function requireCommand(
  rootDir: string,
  runner: NativeCommandRunner,
  command: string,
  args: string[],
  message: string
): Promise<void> {
  const result = await runner(command, args, { cwd: rootDir });
  if (result.exitCode !== 0) {
    throw new Error(`${message}\nCommand: ${renderCommand(command, args)}\n${lastOutput(result.output)}`);
  }
}

async function runChecked(
  rootDir: string,
  runner: NativeCommandRunner,
  command: string,
  args: string[],
  verbose: boolean
): Promise<void> {
  const result = await runner(command, args, { cwd: rootDir });
  if (verbose) printOutput(renderCommand(command, args), result.output);
  if (result.exitCode !== 0) {
    // Caveman upstream has a known packaging bug: caveman-compress.md is missing
    // from the npm package, causing exit code 1 even though the plugin installs
    // successfully. Treat as partial success if the output shows "installed:".
    if (isCavemanPartialSuccess(command, args, result)) {
      printOutput("caveman (partial success)", "Plugin installed but one file was missing from the upstream package. This is a known Caveman packaging bug.");
      return;
    }
    throw new Error(`Native command failed: ${renderCommand(command, args)}\n${lastOutput(result.output)}`);
  }
}

async function runCommand(command: string, args: string[], options: { cwd: string }): Promise<NativeCommandResult> {
  try {
    const resolved = await resolveCommandPath(command);

    // Augment PATH with known non-standard install locations so upstream
    // installers (e.g. Caveman) can detect tools like OpenCode/Codex.
    const extraPaths = [
      join(homedir(), ".opencode", "bin"),
      join(homedir(), ".cargo", "bin")
    ].join(delimiter);
    const augmentedPath = `${extraPaths}${delimiter}${process.env.PATH ?? ""}`;

    const result = await execa(resolved, args, {
      cwd: options.cwd,
      all: true,
      reject: false,
      env: { ...process.env, PATH: augmentedPath }
    });
    return {
      exitCode: result.exitCode ?? 0,
      output: result.all ?? result.stdout ?? result.stderr ?? ""
    };
  } catch (error) {
    return {
      exitCode: 127,
      output: error instanceof Error ? error.message : String(error)
    };
  }
}

async function resolveCommandPath(command: string): Promise<string> {
  // If command already looks like a path, use as-is.
  if (command.includes("/") || command.includes("\\")) return command;

  const exts = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];

  // Search PATH first.
  const pathEntries = (process.env.PATH ?? "").split(delimiter).filter(Boolean);
  for (const entry of pathEntries) {
    for (const ext of exts) {
      const candidate = join(entry, `${command}${ext}`);
      try {
        await access(candidate);
        return candidate;
      } catch { /* keep looking */ }
    }
  }

  // Fall back to common ~/.cargo/bin install location for cargo/rtk.
  if (command === "cargo" || command === "rtk") {
    for (const ext of exts) {
      const candidate = join(homedir(), ".cargo", "bin", `${command}${ext}`);
      try {
        await access(candidate);
        return candidate;
      } catch { /* keep looking */ }
    }
  }

  // Last resort: let execa try the bare name (will fail with a helpful error).
  return command;
}

function isCavemanPartialSuccess(command: string, args: string[], result: NativeCommandResult): boolean {
  const isCaveman = command === "npx" && args.some((a) => a.includes("caveman"));
  if (!isCaveman) return false;
  // The plugin install succeeded if the output reports an installed plugin path,
  // even though a later file copy failed (caveman-compress.md packaging bug).
  return /installed:.*caveman/i.test(result.output) || /plugins[\\/]+caveman/i.test(result.output);
}

function isRtkInstall(operation: NativeOperation): boolean {
  return operation.command === "cargo"
    && operation.args[0] === "install"
    && operation.args.includes("--git")
    && operation.args.includes("https://github.com/rtk-ai/rtk");
}

function isRtkInit(operation: NativeOperation): boolean {
  return operation.command === "rtk" && operation.args[0] === "init";
}

function renderCommand(command: string, args: string[]): string {
  return [command, ...args].join(" ");
}

function lastOutput(output: string): string {
  const lines = output.trim().split(/\r?\n/).filter(Boolean);
  return lines.slice(-30).join("\n");
}

function printOutput(label: string, output: string): void {
  if (!output.trim()) return;
  console.log(`${label}\n${output.trim()}`);
}

/**
 * On Windows, Rust requires either the MSVC linker (`link.exe` from VS Build Tools)
 * or a GNU toolchain. We detect this without running cargo: check for `link.exe`
 * on PATH or under common Visual Studio install dirs, OR check rustup default
 * for a `-gnu` toolchain.
 */
async function detectWindowsLinker(): Promise<boolean> {
  // 1. link.exe somewhere on PATH (set by VS Developer Command Prompt or persistent install)
  const pathEntries = (process.env.PATH ?? "").split(delimiter).filter(Boolean);
  for (const entry of pathEntries) {
    try {
      await access(join(entry, "link.exe"));
      return true;
    } catch { /* keep looking */ }
  }

  // 2. Common Visual Studio install locations
  const vsRoots = [
    "C:\\Program Files\\Microsoft Visual Studio",
    "C:\\Program Files (x86)\\Microsoft Visual Studio",
    "C:\\Program Files\\Microsoft Visual Studio\\2022\\BuildTools",
    "C:\\Program Files (x86)\\Microsoft Visual Studio\\2022\\BuildTools",
    "C:\\BuildTools"
  ];
  for (const root of vsRoots) {
    try {
      await access(root);
      // Found a VS root — assume linker is reachable. cargo will find it
      // through MSVC env vars when invoked from a Developer prompt.
      return true;
    } catch { /* keep looking */ }
  }

  // 3. Check rustup default for GNU toolchain (no MSVC needed)
  try {
    const rustup = join(homedir(), ".cargo", "bin", process.platform === "win32" ? "rustup.exe" : "rustup");
    const result = await execa(rustup, ["show", "active-toolchain"], { reject: false });
    if (result.stdout.includes("-gnu")) return true;
  } catch { /* fall through */ }

  return false;
}
