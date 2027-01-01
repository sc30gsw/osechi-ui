export type Gutter = { readonly holder: HTMLElement | undefined; readonly width: number };

export function gutterOf(area: HTMLElement, side: "start" | "end"): Gutter {
  for (let holder = area.parentElement; holder !== null; holder = holder.parentElement) {
    const { direction, paddingLeft, paddingRight, position } = getComputedStyle(holder);
    const isLeft = (direction === "rtl") === (side === "end");
    const width = Number.parseFloat(isLeft ? paddingLeft : paddingRight);
    if (width > 0 || position === "absolute" || position === "fixed") return { holder, width };
  }
  return { holder: undefined, width: 0 };
}
