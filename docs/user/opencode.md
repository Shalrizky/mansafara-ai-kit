# OpenCode Guide

Mansafara can generate OpenCode project setup in the current repository.

Mansafara does not replace OpenCode. For upstream OpenCode behavior, use the official docs:

- [OpenCode config](https://opencode.ai/docs/config)
- [OpenCode commands](https://opencode.ai/docs/commands/)
- [OpenCode agents CLI](https://opencode.ai/docs/cli/)
- [OpenCode plugins](https://opencode.ai/docs/plugins/)

## Real Setup

```bash
mansafara init --new --target opencode --yes
mansafara target add opencode
```

Expected OpenCode files include:

- `.opencode/opencode.json`
- `.opencode/agents/brainstorm.md`
- `.opencode/agents/engineer.md`
- `.opencode/agents/designer.md`
- `.opencode/agents/research-auditor.md`
- `.opencode/commands/audit.md`
- `.opencode/commands/plan.md`
- `.opencode/commands/build.md`
- `.opencode/commands/design.md`
- `.opencode/commands/review.md`
- `.opencode/commands/update-docs.md`

OpenCode plugins are disabled by default.

## Global OpenCode Setup

```bash
mansafara init --scope global --target opencode --yes
```

This writes:

```txt
~/.config/opencode/opencode.json
```

It does not create `.opencode/` in the current project. Use this when you want OpenCode defaults available across projects.

OpenCode's official config docs describe global config under `~/.config/opencode/` and project config behavior. See [OpenCode config](https://opencode.ai/docs/config).

## Optional Preview

```bash
mansafara init --dry-run --target opencode
mansafara target add opencode --dry-run
```

## Add OpenCode Setup With Mansafara

For a new project:

```bash
mansafara init --new --target opencode --yes
```

For an existing project:

```bash
mansafara target add opencode
mansafara add hallmark --scope project
```

## Add OpenCode Plugins Manually

Mansafara does not generate OpenCode plugins yet. If the user wants plugins, follow the official [OpenCode plugins guide](https://opencode.ai/docs/plugins/).

OpenCode supports project plugins in:

```txt
.opencode/plugins/
```

and global plugins in:

```txt
~/.config/opencode/plugins/
```

OpenCode can also load npm plugin packages through OpenCode config. Mansafara writes its config under `.opencode/opencode.json`.

## Add OpenCode Commands Manually

Mansafara already generates baseline commands under `.opencode/commands/*`. To add your own commands manually, follow the official [OpenCode commands docs](https://opencode.ai/docs/commands/).

The usual project path is:

```txt
.opencode/commands/<command>.md
```
