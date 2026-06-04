# Existing Project Audit Mode

Existing project mode starts with inspection.

Choose this path when the user already has source files. Mansafara can inspect the project and recommend skills, agents, rules, and target setup from the actual stack.

If the project does not exist yet, use [New Project Mode](/user/new-project).

```bash
mansafara audit
mansafara audit --json
mansafara audit --apply
```

The audit engine detects project signals and turns them into recommendations. It looks for package manager, TypeScript, framework, React, shadcn, Radix, database tooling, SEO tooling, API routes, docs, and existing AI setup.

## Apply Preview

`audit --apply` does not write. It composes a preview from:

- Shared adapter actions.
- Active OpenCode and Codex target actions.
- Non-skip audit recommendations.
- Installed project packs.
- Lockfile previews.

Use explicit `add`, `target`, or `init --new --yes` paths for writes.

## After Audit

After reading the preview, the user chooses what to apply:

```bash
mansafara add hallmark --scope project --dry-run
mansafara target add codex --dry-run
mansafara switch codex --dry-run
```

This keeps audit recommendations separate from write decisions.
