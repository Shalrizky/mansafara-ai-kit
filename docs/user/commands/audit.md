# audit

Use `audit` for existing projects.

```bash
mansafara audit
mansafara audit --json
mansafara audit --apply
mansafara audit --json --apply
```

## What It Detects

- package manager
- TypeScript
- framework
- React, shadcn, and Radix
- database tooling
- SEO tooling
- API routes
- docs files
- existing AI setup

## Flags

| Flag | Meaning |
| --- | --- |
| `--json` | Print machine-readable audit output. |
| `--apply` | Compose the recommended setup preview. It does not write. |

## Writes

`audit --apply` is preview-only. It builds a real composition plan but writes nothing.
