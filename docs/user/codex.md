# Codex

When Codex is a selected target, Mansafara writes the project config and optional example scaffolding.

## What gets created

```txt
project/
└─ .codex/
   ├─ config.toml
   ├─ agents/
   │  └─ example-agent.toml
   └─ plugins/
      └─ example/
         └─ .codex-plugin/
            └─ plugin.json
```

## .codex/config.toml

Minimal generated config:

```toml
# Managed by Mansafara AI Kit only where marked.

[features]
# Enable only if user selected features that require it.
# multi_agent = true
```

Mansafara preserves existing config and only patches its managed section. Unknown Codex keys are not added unless the official docs verify them.

## Merge behavior

If `.codex/config.toml` already exists and is unmanaged, Mansafara prompts before touching it:

- Keep existing and add a managed section
- Skip
- Backup and replace (requires confirmation or `--force`)

## Skills

Codex reads repository skills from `.agents/skills/`. Mansafara does **not** create `.codex/skills/` by default.

The example plugin is disabled scaffolding only — it demonstrates structure and is not relied on at runtime.

## Verify

```bash
codex --version
codex doctor
codex exec --cd . "Confirm whether using-superpowers and hallmark are visible as project skills. Do not edit files."
```
