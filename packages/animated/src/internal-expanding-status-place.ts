type Sides = { readonly left: number; readonly right: number };

const margin = 8;

export function shiftOntoTheScreen(width: number, status: Sides, screen: Sides): number {
  const center = (status.left + status.right) / 2;
  const reachesPastTheEnd = Math.max(0, center + width / 2 - screen.right);
  const reachesPastTheStart = Math.max(0, screen.left - (center - width / 2));
  return reachesPastTheStart > 0 ? reachesPastTheStart : -reachesPastTheEnd || 0;
}

export function shiftOf(status: HTMLElement, width: number): number {
  const { left, right } = status.getBoundingClientRect();
  return shiftOntoTheScreen(
    width,
    { left, right },
    { left: margin, right: status.ownerDocument.documentElement.clientWidth - margin },
  );
}
