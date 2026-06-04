# CodeGraph

CodeGraph is represented as MCP-tool metadata only.

| Field | Value |
| --- | --- |
| Pack name | `codegraph` |
| Default scope | project |
| Type | MCP tool |
| Risk | network |

## Current Behavior

```bash
mansafara add codegraph --as mcp --dry-run
```

CodeGraph does not generate MCP config, install tools, or call the network in this phase.

## Why Metadata Only

MCP config changes and networked graph tooling are risky integrations. Mansafara keeps them deferred until a later explicit phase.
