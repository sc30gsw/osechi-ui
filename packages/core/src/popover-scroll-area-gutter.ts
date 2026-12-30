export function gutterOf(area: HTMLElement): number {
  for (let around = area.parentElement; around !== null; around = around.parentElement) {
    const { direction, paddingLeft, paddingRight, position } = getComputedStyle(around);
    const padding = Number.parseFloat(direction === "rtl" ? paddingLeft : paddingRight);
    if (padding > 0 || position === "absolute" || position === "fixed") return padding;
  }
  return 0;
}
