export function slideProgress(rail: HTMLElement, right: number): number {
  const width = Math.round(rail.getBoundingClientRect().width);
  const sign = getComputedStyle(rail).direction === "rtl" ? -1 : 1;
  return width === 0 ? 0 : Math.min(1, Math.max(0, (sign * right) / width));
}
