import { z } from "zod";

export const targetSchema = z.enum(["opencode", "codex", "both"]);
export const scopeSchema = z.enum(["global", "project", "both"]);
export const packScopeSchema = z.enum(["global", "project"]);
export const presetSchema = z.enum(["minimal", "recommended", "full"]);
