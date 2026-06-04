import type { PackDefinition } from "./types.js";

export const codegraphPack: PackDefinition<"codegraph"> = {
  name: "codegraph",
  defaultScope: "project",
  type: "mcp-tool",
  targets: ["shared"],
  risk: "network",
  capabilities: ["code-map", "graph-analysis", "knowledge-graph"],
  enhances: ["research-auditor"],
  source: { repo: "colbymchenry/codegraph", type: "mcp" },
  install: {
    shared: [
      { method: "npm-global", packageName: "@colbymchenry/codegraph" },
      { method: "run-command", command: "codegraph", args: ["install"], description: "Register CodeGraph MCP with your AI tool" },
      { method: "run-command", command: "codegraph", args: ["init"], description: "Index your project into the knowledge graph" }
    ]
  },
  installInstructions: {
    skillContent: `---
name: codegraph
version: latest
source: https://github.com/colbymchenry/codegraph
type: mcp-tool
risk: network
agent: research-auditor
---

# CodeGraph — Codebase Knowledge Graph

Indexes your codebase into a searchable knowledge graph using tree-sitter. Exposes structure via MCP server for AI agent queries.

## Installation

\`\`\`bash
npm i -g @colbymchenry/codegraph   # Install globally
codegraph install                    # Register MCP server with your AI tool
codegraph init                       # Index your project
\`\`\`

## Capabilities

- **Tree-sitter indexing**: Parses 150+ languages into structural representations.
- **Symbol lookup**: Sub-millisecond queries for function, class, and type definitions.
- **Dependency graph**: Maps imports, exports, and call relationships.
- **Change impact**: Identify what's affected when you modify a file or symbol.

## MCP Tools Provided

- \`search_symbols\` — Find functions, classes, types by name or pattern.
- \`get_dependencies\` — List what a file/symbol depends on.
- \`get_dependents\` — List what depends on a file/symbol.
- \`get_file_structure\` — Get the structural overview of a file.

## Rules

- **Requires MCP configuration** — do not enable without explicit user approval.
- **Network risk** — this tool runs an MCP server that your AI tool connects to.
- Use CodeGraph for understanding complex dependency relationships.
- Prefer CodeGraph over manual grep for structural queries.

## Source

Upstream: https://github.com/colbymchenry/codegraph
Install: \`npm i -g @colbymchenry/codegraph\`
`,
    agentUpdates: [
      {
        agent: "research-auditor",
        instruction: "CodeGraph MCP is available for structural code analysis. Use `codegraph` for dependency mapping and symbol lookup. Source: github.com/colbymchenry/codegraph."
      }
    ],
    agentsMdRouting: "Route code mapping and graph analysis through CodeGraph MCP (colbymchenry/codegraph) via Research Auditor agent."
  }
};
