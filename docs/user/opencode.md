# OpenCode Guide

Mansafara can preview and generate OpenCode project setup.

Mansafara does not replace OpenCode. For upstream OpenCode behavior, use the official docs:

- [OpenCode config](https://opencode.ai/docs/config)
- [OpenCode commands](https://opencode.ai/docs/commands/)
- [OpenCode agents CLI](https://opencode.ai/docs/cli/)
- [OpenCode plugins](https://opencode.ai/docs/plugins/)

## Preview OpenCode

```bash
mansafara init --dry-run --target opencode
mansafara target add opencode --dry-run
```

Expected OpenCode files include:

- `opencode.jsonc`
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

## Add OpenCode Setup With Mansafara

For a new project:

```bash
mansafara init --new --dry-run --target opencode
mansafara init --new --yes --target opencode
```

For an existing project:

```bash
mansafara target add opencode --dry-run
mansafara add hallmark --scope project --dry-run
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

OpenCode can also load npm plugin packages through `opencode.json`. Mansafara keeps plugin generation disabled because plugins can run hooks and custom tools.

## Add OpenCode Commands Manually

Mansafara already previews baseline commands under `.opencode/commands/*`. To add your own commands manually, follow the official [OpenCode commands docs](https://opencode.ai/docs/commands/).

The usual project path is:

```txt
.opencode/commands/<command>.md
```
