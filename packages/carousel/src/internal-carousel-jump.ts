import type { CarouselOrientation } from "#/src/internal-carousel-states.ts";

function distanceToRest(slide: HTMLElement, viewport: HTMLElement, axis: CarouselOrientation) {
  const isVertical = axis === "vertical";
  const isMirrored = !isVertical && getComputedStyle(viewport).direction === "rtl";
  const { scrollSnapAlign, scrollMarginBlockStart, scrollMarginInlineStart } =
    getComputedStyle(slide);
  const from = viewport.getBoundingClientRect();
  const to = slide.getBoundingClientRect();
  const before = isVertical ? to.top - from.top : to.left - from.left;
  const after = isVertical ? to.bottom - from.bottom : to.right - from.right;
  if (scrollSnapAlign === "center") return (before + after) / 2;
  if (scrollSnapAlign === "end") return isMirrored ? before : after;
  const margin = Number.parseFloat(isVertical ? scrollMarginBlockStart : scrollMarginInlineStart);
  return isMirrored ? after + margin : before - margin;
}

export function jumpToNextPage(
  viewport: HTMLElement,
  slides: readonly Element[],
  axis: CarouselOrientation,
) {
  const last = slides.findLastIndex((slide) => slide.hasAttribute("data-active"));
  const next = slides[last + 1] ?? slides[0];
  if (!(next instanceof HTMLElement)) return;
  const distance = distanceToRest(next, viewport, axis);
  viewport.scrollTo({
    ...(axis === "vertical"
      ? { top: viewport.scrollTop + distance }
      : { left: viewport.scrollLeft + distance }),
    behavior: "instant",
  });
}
