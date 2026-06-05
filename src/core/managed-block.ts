export function replaceManagedBlock(existing: string, start: string, end: string, body: string): string {
  const block = `${start}\n${body.trimEnd()}\n${end}`;
  const startIndex = existing.indexOf(start);
  const endIndex = existing.indexOf(end);

  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    const prefix = existing.trimEnd();
    return `${prefix}${prefix ? "\n\n" : ""}${block}\n`;
  }

  const before = existing.slice(0, startIndex);
  const after = existing.slice(endIndex + end.length);
  return `${before}${block}${after.startsWith("\n") ? after : `\n${after}`}`;
}

