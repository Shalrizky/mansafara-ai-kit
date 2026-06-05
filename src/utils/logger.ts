import pc from "picocolors";

const BANNER_LINES = [
  "  __  __                        __                   ",
  " |  \\/  | __ _ _ __  ___ __ _ / _| __ _ _ __ __ _   ",
  " | |\\/| |/ _` | '_ \\/ __/ _` | |_ / _` | '__/ _` |  ",
  " | |  | | (_| | | | \\__ \\ (_| |  _| (_| | | | (_| |  ",
  " |_|  |_|\\__,_|_| |_|___/\\__,_|_|  \\__,_|_|  \\__,_|  "
];

// Brand palette: purple + gold + white.
const purple = (s: string): string => `\x1b[38;5;141m${s}\x1b[0m`;
const gold = (s: string): string => `\x1b[38;5;220m${s}\x1b[0m`;

export function printBanner(): void {
  console.log("");
  BANNER_LINES.forEach((line, index) => {
    // Top rows purple, fading into gold on the last two rows.
    const color = index >= BANNER_LINES.length - 2 ? gold : purple;
    console.log(pc.bold(color(line)));
  });
  console.log(`  ${pc.white(pc.bold("AI Kit"))} ${pc.dim("\u2014 safe setup for OpenCode + Codex")}`);
  console.log("");
}

export const symbols = {
  success: pc.green("✔"),
  active: pc.magenta("●"),
  option: pc.dim("○"),
  warn: pc.yellow("▲"),
  error: pc.red("✖"),
  info: pc.magenta("ℹ")
} as const;

export type ChangeAction = "create" | "update" | "skip" | "delete" | "patch" | "native";

const actionStyles: Record<ChangeAction, (value: string) => string> = {
  create: pc.green,
  update: pc.yellow,
  patch: pc.yellow,
  skip: pc.dim,
  delete: pc.red,
  native: pc.cyan
};

export const logger = {
  title(value: string): void {
    console.log(pc.bold(value));
  },
  item(label: string, value: string): void {
    console.log(`${pc.dim(`${label}:`)} ${value}`);
  },
  list(value: string): void {
    console.log(`  ${value}`);
  },
  info(value: string): void {
    console.log(value);
  },
  step(value: string): void {
    console.log(`${symbols.active} ${value}`);
  },
  success(value: string): void {
    console.log(`${symbols.success} ${value}`);
  },
  warn(value: string): void {
    console.warn(`${symbols.warn} ${value}`);
  },
  error(value: string): void {
    console.error(`${symbols.error} ${value}`);
  },
  /** Render a file change line: "CREATE  path" with color + description. */
  change(action: ChangeAction, path: string, description?: string): void {
    const style = actionStyles[action];
    const label = style(action.toUpperCase().padEnd(7));
    const suffix = description ? pc.dim(`  ${description}`) : "";
    console.log(`  ${label} ${path}${suffix}`);
  }
};
