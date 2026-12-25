export function acceptsTheRequest<Item>(
  open: readonly Item[],
  next: readonly Item[],
  multiple: boolean,
  disableCollapse: boolean,
): boolean {
  return multiple || !disableCollapse || open.length === 0 || next.length > 0;
}
