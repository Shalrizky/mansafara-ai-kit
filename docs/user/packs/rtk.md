# RTK

RTK is represented as a native-first token-saving pack.

| Field | Value |
| --- | --- |
| Pack name | `rtk` |
| Default scope | global |
| Type | native integration |
| Risk | executable |

## Native Planning Commands

```bash
mansafara rtk status
mansafara rtk enable --target opencode --global
mansafara rtk enable --target codex --global
```

These commands detect and describe native setup. They do not install RTK or run RTK init.

## Project Fallback Skill

```bash
mansafara add rtk --scope project --dry-run
```

This previews `.agents/skills/rtk-token-optimizer/SKILL.md`.

Mansafara does not reimplement RTK rewrite logic.
