# OpenCode

When OpenCode is a selected target, Mansafara writes the project config and local extension scaffolding.

## What gets created

```txt
project/
├─ opencode.json             # config at project root
└─ .opencode/
   ├─ agents/example-agent.md
   ├─ commands/example-command.md
   ├─ plugins/example-plugin.ts
   ├─ tools/example-tool.ts
   └─ package.json
```

`opencode.json` lives at the **project root**, per the [OpenCode config docs](https://opencode.ai/docs/config/). OpenCode looks for it in the current directory then traverses up to the nearest git root.

## opencode.json

Minimal generated config:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": []
}
```

When Superpowers is selected, the plugin entry is added:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]
}
```

OpenCode installs git-backed plugins automatically via Bun at startup, then registers all skills.

## Merge behavior

If `opencode.json` already exists, Mansafara **merges** rather than overwrites:

- Your keys are preserved.
- Existing plugin entries are preserved.
- New plugin entries are appended only if missing.
- Invalid JSON triggers a backup-and-fail with an actionable message.

## Skills

OpenCode reads shared project skills from `.agents/skills/`. Mansafara does **not** create `.opencode/skills/` by default — the goal is one shared skill source for both tools.

## Verify

```bash
opencode --version
node -e "JSON.parse(require('fs').readFileSync('opencode.json','utf8')); console.log('ok')"
opencode run --print-logs "List available project skills. Do not edit files."
opencode run --print-logs "Tell me about your superpowers"
```
