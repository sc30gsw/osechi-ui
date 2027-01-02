export type Gutter = {
  readonly holder: HTMLElement | undefined;
  readonly width: number;
  readonly barAtStart: boolean;
};

export function gutterOf(area: HTMLElement, pinned: "left" | "right" | undefined): Gutter {
  const rightToLeft = getComputedStyle(area).direction === "rtl";
  const barIsLeft = pinned === undefined ? rightToLeft : pinned === "left";
  const barAtStart = barIsLeft !== rightToLeft;
  for (let holder = area.parentElement; holder !== null; holder = holder.parentElement) {
    const { paddingLeft, paddingRight, position } = getComputedStyle(holder);
    const width = Number.parseFloat(barIsLeft ? paddingLeft : paddingRight);
    if (width > 0 || position === "absolute" || position === "fixed") {
      return { holder, width, barAtStart };
    }
  }
  return { holder: undefined, width: 0, barAtStart };
}
