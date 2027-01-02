import type { CompareOrientation } from "#/src/compare-slider-values.ts";

export function shareUnder(
  { clientX, clientY, currentTarget }: MouseEvent & { currentTarget: HTMLElement },
  orientation: CompareOrientation,
): number {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  return orientation === "vertical" ? (clientY - top) / height : (clientX - left) / width;
}
