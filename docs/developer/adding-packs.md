# Adding Or Updating Packs

Every planned pack should have a module in `src/packs/`.

## Add A Pack

1. Create `src/packs/<name>.ts`.
2. Export a typed pack definition.
3. Export it from `src/packs/index.ts`.
4. Add or update registry tests.
5. Add command/composer tests if the pack generates files.

## Pack Metadata

Pack definitions include:

- name
- default scope
- type
- targets
- risk
- capabilities
- optional activation or enhancement metadata

## Safe Behavior

Skill and audit packs may generate safe `.agents/skills/<pack>/SKILL.md` files.

Risky packs must stay metadata-only unless a later implementation explicitly implements and tests the risky path. CodeGraph is currently represented as MCP metadata and does not generate MCP config.

RTK and Caveman must stay native/source-first. Do not reimplement their engines.
