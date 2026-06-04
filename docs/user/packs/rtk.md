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
mansafara add rtk --scope project
```

This tries the configured upstream RTK install route. If install succeeds, Mansafara writes `.agents/skills/rtk-token-optimizer/SKILL.md` when needed. If install fails, Mansafara aborts without registering the pack.

## Native Install Route

RTK's official repository documents a native install path for macOS Homebrew users:

```bash
brew install rtk
```

It also documents Linux/macOS quick install, Cargo install, and release binaries.

Mansafara does not reimplement RTK rewrite logic.
