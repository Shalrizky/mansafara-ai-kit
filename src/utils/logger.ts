import pc from "picocolors";

export const logger = {
  title(message: string): void {
    console.log(pc.bold(pc.cyan(message)));
  },

  info(message: string): void {
    console.log(message);
  },

  item(label: string, value: string): void {
    console.log(`${pc.dim("-")} ${label}: ${pc.green(value)}`);
  },

  check(ok: boolean, label: string): void {
    const marker = ok ? pc.green("ok") : pc.red("missing");
    console.log(`${pc.dim("-")} ${label}: ${marker}`);
  },

  list(message: string): void {
    console.log(`${pc.dim("-")} ${message}`);
  },

  error(message: string): void {
    console.error(pc.red(message));
  }
};
