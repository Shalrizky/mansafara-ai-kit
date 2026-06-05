# Packs

Mansafara v1 supports four packs:

| Pack | Type | Scope | Source |
|---|---|---|---|
| **Superpowers** | Project skill | Project only | [obra/superpowers](https://github.com/obra/superpowers) |
| **Hallmark** | Project skill | Project only | [nutlope/hallmark](https://github.com/nutlope/hallmark) |
| **RTK** | Token reducer | Project + Global | [rtk-ai/rtk](https://github.com/rtk-ai/rtk) |
| **Caveman** | Token reducer | Project + Global | [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) |

## Project skills (Superpowers, Hallmark)

Both are installed by **fetching their real upstream content** into the project's shared skill root:

```txt
.agents/skills/<skill-name>/
```

Both OpenCode and Codex read from there.

- [Superpowers details](/user/superpowers)
- [Hallmark details](/user/hallmark)

## Token reducers (RTK, Caveman)

Native upstream tools that work alongside your AI tools. Each can be configured per project, globally, or both.

- [RTK details](/user/rtk)
- [Caveman details](/user/caveman)

## Selection in `mansa init`

```bash
# All four
mansa init --target both --packs superpowers,hallmark --token-reducers rtk,caveman --yes

# Skills only, no token reducers
mansa init --target both --packs superpowers,hallmark --skip-token-reducer --yes

# Just one skill
mansa init --target opencode --packs hallmark --skip-token-reducer --yes
```

## Add later

```bash
mansa add superpowers --target opencode
mansa add hallmark --target both
mansa add rtk
mansa add caveman --target opencode
```
