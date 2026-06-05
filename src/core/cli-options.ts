export type CommonWriteOptions = {
  cwd?: string;
  dryRun?: boolean;
  yes?: boolean;
  force?: boolean;
  verbose?: boolean;
  json?: boolean;
  noInstall?: boolean;
  install?: boolean;
};

export function resolveCommandCwd(options: { cwd?: string }): string {
  return options.cwd ?? process.cwd();
}

export function printJson(value: unknown): void {
  console.log(JSON.stringify(value, null, 2));
}

export function shouldSkipInstall(options: Pick<CommonWriteOptions, "install" | "noInstall">): boolean {
  return Boolean(options.noInstall) || options.install === false;
}
