import fg from "fast-glob";
import fs from "fs-extra";
import { join } from "node:path";

export type PackageManager = "pnpm" | "npm" | "yarn" | "bun" | "unknown";
export type Framework = "next" | "vite" | "node" | "unknown";
export type Database = "prisma" | "drizzle" | "none";
export type SeoTool = "react-helmet" | "react-helmet-async" | "next-metadata" | "none";

export type ProjectAudit = {
  rootDir: string;
  packageManager: PackageManager;
  language: {
    typescript: boolean;
  };
  framework: Framework;
  dependencies: string[];
  ui: {
    react: boolean;
    shadcn: boolean;
    radix: boolean;
  };
  database: Database;
  seo: SeoTool;
  apiRoutes: boolean;
  docs: {
    markdownFiles: string[];
  };
  aiSetup: {
    agentsMd: boolean;
    agentsSkills: boolean;
    opencode: boolean;
    codex: boolean;
    config: boolean;
    lockfile: boolean;
  };
};

export async function detectProject(rootDir = process.cwd()): Promise<ProjectAudit> {
  const packageJson = await readPackageJson(rootDir);
  const dependencies = packageJson ? Object.keys({ ...packageJson.dependencies, ...packageJson.devDependencies }) : [];

  return {
    rootDir,
    packageManager: await detectPackageManager(rootDir),
    language: {
      typescript: await anyExists(rootDir, ["tsconfig.json", "src/**/*.ts", "src/**/*.tsx"])
    },
    framework: await detectFramework(rootDir, dependencies),
    dependencies,
    ui: {
      react: dependencies.includes("react"),
      shadcn: await pathExists(rootDir, "components.json"),
      radix: dependencies.some((dependency) => dependency.startsWith("@radix-ui/react-"))
    },
    database: await detectDatabase(rootDir, dependencies),
    seo: detectSeo(dependencies, await pathExists(rootDir, "next.config.ts") || await pathExists(rootDir, "next.config.js")),
    apiRoutes: await detectApiRoutes(rootDir),
    docs: {
      markdownFiles: await fg(["*.md", "*.mdx", "docs/**/*.md", "docs/**/*.mdx"], { cwd: rootDir, onlyFiles: true })
    },
    aiSetup: {
      agentsMd: await pathExists(rootDir, "AGENTS.md"),
      agentsSkills: await pathExists(rootDir, ".agents/skills"),
      opencode: await anyExists(rootDir, [".opencode/opencode.json", ".opencode"]),
      codex: await pathExists(rootDir, ".codex"),
      config: await pathExists(rootDir, "ai-stack.config.json"),
      lockfile: await pathExists(rootDir, "ai-stack.lock.json")
    }
  };
}

async function detectPackageManager(rootDir: string): Promise<PackageManager> {
  if (await pathExists(rootDir, "pnpm-lock.yaml")) return "pnpm";
  if (await pathExists(rootDir, "package-lock.json")) return "npm";
  if (await pathExists(rootDir, "yarn.lock")) return "yarn";
  if (await pathExists(rootDir, "bun.lockb")) return "bun";
  return "unknown";
}

async function detectFramework(rootDir: string, dependencies: string[]): Promise<Framework> {
  if (await anyExists(rootDir, ["next.config.ts", "next.config.js", "next.config.mjs"]) || dependencies.includes("next")) {
    return "next";
  }

  if (await anyExists(rootDir, ["vite.config.ts", "vite.config.js", "vite.config.mjs"]) || dependencies.includes("vite")) {
    return "vite";
  }

  if (dependencies.includes("express") || dependencies.includes("fastify") || dependencies.includes("@nestjs/core")) {
    return "node";
  }

  return "unknown";
}

async function detectDatabase(rootDir: string, dependencies: string[]): Promise<Database> {
  if (await pathExists(rootDir, "prisma/schema.prisma") || dependencies.includes("prisma") || dependencies.includes("@prisma/client")) {
    return "prisma";
  }

  if (await anyExists(rootDir, ["drizzle.config.ts", "drizzle.config.js"]) || dependencies.includes("drizzle-orm")) {
    return "drizzle";
  }

  return "none";
}

function detectSeo(dependencies: string[], hasNextConfig: boolean): SeoTool {
  if (dependencies.includes("react-helmet-async")) return "react-helmet-async";
  if (dependencies.includes("react-helmet")) return "react-helmet";
  if (hasNextConfig) return "next-metadata";
  return "none";
}

async function detectApiRoutes(rootDir: string): Promise<boolean> {
  const matches = await fg(["src/app/api/**/*", "app/api/**/*", "pages/api/**/*", "src/routes/**/*", "routes/**/*"], {
    cwd: rootDir,
    onlyFiles: true
  });

  return matches.length > 0;
}

async function readPackageJson(rootDir: string): Promise<{ dependencies?: Record<string, string>; devDependencies?: Record<string, string> } | null> {
  const path = join(rootDir, "package.json");
  if (!(await fs.pathExists(path))) {
    return null;
  }

  return JSON.parse(await fs.readFile(path, "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
}

async function anyExists(rootDir: string, patterns: string[]): Promise<boolean> {
  const directPaths = patterns.filter((pattern) => !pattern.includes("*"));
  for (const path of directPaths) {
    if (await pathExists(rootDir, path)) {
      return true;
    }
  }

  const globPatterns = patterns.filter((pattern) => pattern.includes("*"));
  if (globPatterns.length === 0) {
    return false;
  }

  const matches = await fg(globPatterns, { cwd: rootDir, onlyFiles: false });
  return matches.length > 0;
}

async function pathExists(rootDir: string, path: string): Promise<boolean> {
  return fs.pathExists(join(rootDir, path));
}
