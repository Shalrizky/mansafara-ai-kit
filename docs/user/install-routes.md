# Install Routes

This page shows the real install routes around Mansafara, RTK, and Caveman.

There are three different layers:

1. The `mansafara` CLI itself.
2. Project-local files that Mansafara writes into the current repository.
3. Upstream global or native installs owned by RTK, Caveman, OpenCode, or Codex.
4. User-level OpenCode/Codex config that Mansafara can write during global init.

## 1. How The `mansafara` Command Becomes Available

Cloning this repository does not automatically put `mansafara` on your PATH.

Typical routes are:

| Route | What you run | When to use it |
| --- | --- | --- |
| Repository development | `pnpm dev <command>` | You are working inside this repo. |
| Built local binary | `node dist/cli.js <command>` | You built the repo and want to test the CLI output. |
| Linked local package | link the package with your package manager, then run `mansafara <command>` | You want to test the real binary before publishing. |
| Published package | `npx @mansafara/ai-kit <command>` or `pnpm dlx @mansafara/ai-kit <command>` | You are using the package after publish. |
| Global package install | install the package globally, then run `mansafara <command>` | You want the binary on your machine PATH. |

If you want to test the real binary from this repo first:

```bash
pnpm install
pnpm build
node dist/cli.js doctor
```

If you want `mansafara ...` itself before publish, use your package manager's local link flow after build.

Common examples are:

```bash
pnpm build
pnpm link --global
mansafara doctor
```

or:

```bash
pnpm build
npm link
mansafara doctor
```

## 2. Project-Local Setup Routes

These commands write files into the current project. They do not install a global CLI, do not patch your home directory, and do not install RTK or Caveman natively.

### Interactive Setup

```bash
mansafara init
```

This opens the setup wizard and lets you choose:

- scope: `project`, `global`, or `both`
- target: `opencode`, `codex`, or `both`
- project mode: new or existing
- token saving preferences
- optional packs
- risky integration policy

If you choose `global`, the wizard skips the project mode question. If scope includes `project` and there is no `package.json`, the wizard automatically treats the folder as a new project.

### Global Tool Config Setup

```bash
mansafara init --scope global --target opencode --yes
mansafara init --scope global --target codex --yes
mansafara init --scope global --target both --yes
```

This writes user-level tool config, not repository files.

Expected global outputs:

- `~/.config/opencode/opencode.json`
- `~/.codex/config.toml`
- `~/.codex/rules/default.rules`

Use this when you want Mansafara defaults available across projects. This does not create `AGENTS.md`, `.agents/`, `.opencode/`, `.codex/`, `ai-stack.config.json`, or `ai-stack.lock.json` in the current folder.

To preview first:

```bash
mansafara init --scope global --target both --dry-run
```

### Non-Interactive New Project Setup

```bash
mansafara init --new --target both --yes
mansafara init --new --target opencode --yes
mansafara init --new --target codex --yes
```

This is the simplest real write path when you are starting from an empty folder and want Mansafara to set up AI files first.

Expected project-local outputs can include:

- `AGENTS.md`
- `ai-stack.config.json`
- `ai-stack.lock.json`
- `.agents/skills/*`
- `.opencode/opencode.json`
- `.opencode/*`
- `.codex/*`

### Existing Project Target Setup

```bash
mansafara target add opencode
mansafara target add codex
mansafara target add both
```

This writes shared setup plus target-specific files into the current project. It is why you saw `AGENTS.md`, `.agents/skills/*`, `.codex/*`, and `.opencode/*` appear in your repository.

### Pack Setup

```bash
mansafara add hallmark --scope project
mansafara add caveman --scope project
mansafara add rtk --scope project
```

Project-scope `add` writes config, lockfile, and safe skill files into the current repository.

## 3. Caveman Routes

Mansafara supports Caveman in two different ways.

### Caveman Through Mansafara In A Project

```bash
mansafara add caveman --scope project
```

This now tries the upstream Caveman install route for the selected target, then creates or updates:

- `.agents/skills/caveman/SKILL.md`
- updates to `ai-stack.config.json`
- updates to `ai-stack.lock.json`

If you also run `init` or `target add`, you will usually also have a managed `AGENTS.md` from the shared adapter.

If the upstream installer fails, Mansafara aborts the add operation and does not register the pack in config or lockfile.

### Caveman Upstream Global Or Agent-Native Install

According to Caveman's official install guide, Caveman also has agent-specific native routes such as:

- OpenCode: plugin plus workspace instructions
- Codex CLI: per-session skill activation
- Cursor, Windsurf, and similar tools: skill install, optionally with always-on init files

See the official install matrix for the exact commands and per-agent behavior:

- [Caveman INSTALL.md](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md)

For `mansafara add caveman --scope global`, Mansafara uses the upstream agent-native route for the selected target and writes no project files. If that upstream command fails, Mansafara stops and does not register Caveman in the current project.

## 4. RTK Routes

RTK also has two routes.

### RTK Through Mansafara In A Project

```bash
mansafara add rtk --scope project
```

This now tries the upstream RTK install route, then creates or updates:

- `.agents/skills/rtk-token-optimizer/SKILL.md`
- updates to `ai-stack.config.json`
- updates to `ai-stack.lock.json`

On macOS the RTK native route uses Homebrew. On Windows there is no configured automatic RTK binary install route, so Mansafara aborts and tells the user to install RTK manually.

### RTK Native Install

RTK's official repository documents native install routes including:

- macOS Homebrew: `brew install rtk`
- Linux/macOS quick install script
- Cargo install
- prebuilt binaries, including Windows zip releases

Official source:

- [RTK repository and install section](https://github.com/rtk-ai/rtk)

So yes: `brew install rtk` is the configured native RTK route for macOS.

## 5. What Is Global Versus Project

Here is the important split:

| Thing | Project-local | Global/native |
| --- | --- | --- |
| `mansafara target add codex` | Yes | No |
| `mansafara target add opencode` | Yes | No |
| `mansafara add hallmark --scope project` | Yes | No |
| `mansafara add caveman --scope project` | Yes | No |
| `mansafara add rtk --scope project` | Yes | No |
| `mansafara init --scope global --target opencode --yes` | No | Writes `~/.config/opencode/opencode.json` |
| `mansafara init --scope global --target codex --yes` | No | Writes `~/.codex/config.toml` and rules |
| `mansafara caveman enable --scope global` | No, planning only | Describes global intent |
| `mansafara rtk enable --target codex --global` | No, planning only | Describes global intent |
| Caveman upstream installer | Sometimes repo files, sometimes home/config files, depends on agent | Yes |
| RTK upstream binary install | No | Yes |

If you want the current repository to gain OpenCode, Codex, AGENTS, and skill files, use Mansafara project-local commands.

If you want a machine-wide native tool install, that belongs to the upstream tool's own installer or binary flow.
