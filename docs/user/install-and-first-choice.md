# Install And First Choice

When someone first meets Mansafara, there are two different situations:

1. **Package user**: you want to use Mansafara in your own project.
2. **Package developer**: you cloned this repository because you want to change Mansafara itself.

Those two situations use different commands.

For flag meanings such as `--dry-run`, `--dry`, `--new`, `--yes`, `--target`, and `--scope`, see [Flags Reference](/user/flags).

## If You Are A Package User

After Mansafara is published, users should run the package through their preferred JavaScript package manager.

Examples:

```bash
npx @mansafara/ai-kit doctor
pnpm dlx @mansafara/ai-kit doctor
yarn dlx @mansafara/ai-kit doctor
bunx @mansafara/ai-kit doctor
```

After installing globally or adding the binary to a project script, the command becomes:

```bash
mansafara doctor
```

Mansafara should not require users to use `pnpm`. `pnpm` is the package manager for this repository, not the only way end users can run the CLI after publication.

## If You Are A Package Developer

If you cloned the Mansafara repository, use the development scripts:

```bash
pnpm install
pnpm dev doctor
pnpm test:run
pnpm build
```

In this repo, `pnpm dev <command>` runs `tsx src/cli.ts <command>`.

## Why `mansafara` Might Not Work Yet

The direct command:

```bash
mansafara doctor
```

works only when the package binary is installed or linked.

In a fresh clone, `mansafara` may fail because the package has not been published, globally installed, linked, or built into a local binary path. Use one of these instead:

```bash
pnpm dev doctor
pnpm build
node dist/cli.js doctor
```

For local binary testing after build, package managers can also expose the bin through their usual local execution tools.

## The First Setup Choice

After the CLI runs, the user chooses a setup path.

| Choice | Use When | Preview Command |
| --- | --- | --- |
| New project | You are preparing AI setup before app scaffolding exists. | `mansafara init --new --dry-run` |
| Existing project | You already have source files and want Mansafara to inspect them. | `mansafara audit` |
| Target only | You only want OpenCode or Codex files. | `mansafara target add codex --dry-run` |
| Pack only | You only want a skill pack such as Hallmark. | `mansafara add hallmark --scope project --dry-run` |

## The Choice Scheme

Mansafara decisions happen in this order:

1. **Run mode**: package user binary, local dev command, or built `dist/cli.js`.
2. **Project mode**: new project or existing project audit.
3. **Target**: OpenCode, Codex, or both.
4. **Scope**: project, global, or both.
5. **Packs**: safe skill packs, native-first RTK, passive Caveman, or metadata-only tools.
6. **Write mode**: dry-run preview first; explicit write only when supported.

## Recommended First Flow

For a user with an existing project:

```bash
mansafara doctor
mansafara audit
mansafara audit --apply
mansafara add hallmark --scope project --dry-run
```

For a new project:

```bash
mansafara doctor
mansafara init --new --dry-run --preset recommended
mansafara init --new --yes
```

Use `--yes` only after the dry-run output looks right.

## About `pnpm init mansa`

That command does not exist yet.

`pnpm init <name>` usually belongs to a dedicated initializer package flow. Mansafara is currently a CLI package with a `bin`, not a `pnpm init mansa` initializer. For now, use:

```bash
mansafara init --new --dry-run
```

or, in this repository:

```bash
pnpm dev init --new --dry-run
```
