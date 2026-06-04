export type ManagedBlockStyle = "markdown" | "toml";

export type ManagedBlockMarkers = {
  start: string;
  end: string;
};

export function getManagedBlockMarkers(id: string, style: ManagedBlockStyle): ManagedBlockMarkers {
  const prefix = style === "markdown" ? "<!--" : "#";
  const suffix = style === "markdown" ? " -->" : "";

  return {
    start: `${prefix} mansafara:start ${id}${suffix}`,
    end: `${prefix} mansafara:end ${id}${suffix}`
  };
}

export function createManagedBlock(id: string, body: string, style: ManagedBlockStyle): string {
  const markers = getManagedBlockMarkers(id, style);
  const normalizedBody = body.trimEnd();

  return `${markers.start}\n${normalizedBody}\n${markers.end}`;
}

export function upsertManagedBlock(
  existing: string,
  id: string,
  body: string,
  style: ManagedBlockStyle
): string {
  const markers = getManagedBlockMarkers(id, style);
  const block = createManagedBlock(id, body, style);
  const escapedStart = escapeRegExp(markers.start);
  const escapedEnd = escapeRegExp(markers.end);
  const blockPattern = new RegExp(`${escapedStart}[\\s\\S]*?${escapedEnd}`, "m");

  if (blockPattern.test(existing)) {
    return ensureTrailingNewline(existing.replace(blockPattern, block));
  }

  const separator = existing.trim().length > 0 ? "\n\n" : "";
  return ensureTrailingNewline(`${existing.trimEnd()}${separator}${block}`);
}

export function removeManagedBlock(existing: string, id: string, style: ManagedBlockStyle): string {
  const markers = getManagedBlockMarkers(id, style);
  const escapedStart = escapeRegExp(markers.start);
  const escapedEnd = escapeRegExp(markers.end);
  const blockPattern = new RegExp(`\\n?${escapedStart}[\\s\\S]*?${escapedEnd}\\n?`, "m");

  return ensureTrailingNewline(existing.replace(blockPattern, "\n").trimEnd());
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ensureTrailingNewline(value: string): string {
  return value.endsWith("\n") ? value : `${value}\n`;
}
