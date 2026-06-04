# Testing And Verification

Run the standard checks after code changes:

```bash
pnpm typecheck
pnpm test:run
pnpm build
```

Run docs checks after docs changes:

```bash
pnpm docs:build
pnpm dev docs check --dry
```

Run CLI smoke checks for changed command groups. Useful examples:

```bash
pnpm dev doctor
pnpm dev audit --apply
pnpm dev init --new --dry-run --preset full
pnpm dev add hallmark taste-skill --scope project --dry-run
pnpm dev docs update --dry
pnpm dev sync --dry
```

## Test Style

- Test plan builders directly where possible.
- Use temporary directories for write behavior.
- Assert dry-run commands do not create managed setup files.
- Keep fixture projects small and dependency-free.
