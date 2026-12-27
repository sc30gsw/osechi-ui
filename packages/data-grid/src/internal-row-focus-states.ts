export function tabStopOf(rows: readonly string[], held: string | undefined): string | undefined {
  return held !== undefined && rows.includes(held) ? held : rows[0];
}

export function rowReachedBy(
  key: string,
  from: string,
  rows: readonly string[],
): string | undefined {
  const index = rows.indexOf(from);
  if (key === "ArrowDown") return rows[index + 1] ?? from;
  if (key === "ArrowUp") return rows[index - 1] ?? from;
  if (key === "Home") return rows[0];
  if (key === "End") return rows.at(-1);
  return undefined;
}
