export function acceptsTheRequest<Item>(
  open: readonly Item[],
  next: readonly Item[],
  multiple: boolean,
  disableCollapse: boolean,
): boolean {
  return multiple || !disableCollapse || open.length === 0 || next.length > 0;
}

export function toggled<Item>(open: readonly Item[], item: Item, multiple: boolean): Item[] {
  if (open.includes(item)) return open.filter((each) => each !== item);
  return multiple ? [...open, item] : [item];
}
