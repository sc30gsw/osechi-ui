import type { CarouselOrientation } from "#/src/internal-carousel-states.ts";

const leftForTheSpring = 2;

function shownSlidesOf(viewport: HTMLElement) {
  return [...viewport.querySelectorAll<HTMLElement>("[data-slot=carousel-item]")].filter(
    (slide) =>
      slide.closest("[data-slot=carousel-viewport]") === viewport &&
      slide.getClientRects().length > 0,
  );
}

const isPlacedIn = (viewport: HTMLElement, parent: Element | null): parent is HTMLElement =>
  parent !== null && parent !== viewport && "offsetParent" in parent;

function offsetIn(
  viewport: HTMLElement,
  slide: HTMLElement,
  side: "offsetLeft" | "offsetTop",
): number {
  return isPlacedIn(viewport, slide.offsetParent)
    ? slide[side] + offsetIn(viewport, slide.offsetParent, side)
    : slide[side];
}

function restOf(slide: HTMLElement, viewport: HTMLElement, axis: CarouselOrientation) {
  const isVertical = axis === "vertical";
  const isMirrored = !isVertical && getComputedStyle(viewport).direction === "rtl";
  const { scrollSnapAlign, scrollMarginBlockStart, scrollMarginInlineStart } =
    getComputedStyle(slide);
  const near = offsetIn(viewport, slide, isVertical ? "offsetTop" : "offsetLeft");
  const far = isVertical
    ? near + slide.offsetHeight - viewport.clientHeight
    : near + slide.offsetWidth - viewport.clientWidth;
  if (scrollSnapAlign === "center") return (near + far) / 2;
  if (scrollSnapAlign === "end") return isMirrored ? near : far;
  const margin = Number.parseFloat(isVertical ? scrollMarginBlockStart : scrollMarginInlineStart);
  return isMirrored ? far + margin : near - margin;
}

function withinTheScroll(rest: number, viewport: HTMLElement, axis: CarouselOrientation) {
  if (axis === "vertical") {
    return Math.min(Math.max(rest, 0), viewport.scrollHeight - viewport.clientHeight);
  }
  const end = viewport.scrollWidth - viewport.clientWidth;
  return getComputedStyle(viewport).direction === "rtl"
    ? Math.min(Math.max(rest, -end), 0)
    : Math.min(Math.max(rest, 0), end);
}

const positionOf = (viewport: HTMLElement, axis: CarouselOrientation) =>
  axis === "vertical" ? viewport.scrollTop : viewport.scrollLeft;

function scrollToRest(viewport: HTMLElement, rest: number, axis: CarouselOrientation) {
  const isVertical = axis === "vertical";
  const from = positionOf(viewport, axis);
  const tellsOfTheEnd = Reflect.has(viewport, "onscrollend");
  const to = withinTheScroll(rest, viewport, axis);
  if (!tellsOfTheEnd && Math.abs(to - from) < leftForTheSpring) return;
  const left = tellsOfTheEnd ? 0 : Math.sign(to - from) * leftForTheSpring;
  if (!tellsOfTheEnd) viewport.style.scrollSnapType = "none";
  viewport.scrollTo({ [isVertical ? "top" : "left"]: to - left, behavior: "instant" });
}

export function createCarouselJump() {
  let isMovingToASlide = false;
  return {
    startsMoving: () => {
      isMovingToASlide = true;
    },
    stopsMoving: () => {
      isMovingToASlide = false;
    },
    jumpsAheadOfTheSpring: (viewport: HTMLElement, axis: CarouselOrientation) => {
      if (isMovingToASlide) return;
      const slides = shownSlidesOf(viewport);
      const last = slides.findLastIndex((slide) => slide.hasAttribute("data-active"));
      const next = slides[last + 1] ?? slides[0];
      if (next !== undefined) scrollToRest(viewport, restOf(next, viewport, axis), axis);
    },
  };
}
