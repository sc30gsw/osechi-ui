export function acceptsTheRequest<Item>(
  open: readonly Item[],
  next: readonly Item[],
  multiple: boolean,
  disableCollapse: boolean,
): boolean {
  return multiple || !disableCollapse || open.length === 0 || next.length > 0;
}

export function pressedInNewest<Item>(
  shown: readonly Item[],
  newest: readonly Item[],
  next: readonly Item[],
): Item[] {
  const kept = newest.filter((item) => next.includes(item) || !shown.includes(item));
  const opened = next.filter((item) => !shown.includes(item) && !newest.includes(item));
  return [...kept, ...opened];
}
