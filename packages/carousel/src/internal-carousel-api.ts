import type { Behaviour, carousel } from "@osechi/core/authoring";
import type { Autoplay } from "#/src/internal-carousel-autoplay.ts";
import type { CarouselApi } from "#/src/types.ts";

export function carouselApiOf(
  behaviour: Pick<Behaviour<typeof carousel>, "api" | "subscribe">,
  viewport: () => HTMLElement | undefined,
  autoplay: Autoplay,
): CarouselApi {
  const onSelect = (listener: () => void) => {
    let page = behaviour.api.getPage();
    return behaviour.subscribe(() => {
      if (behaviour.api.getPage() === page) return;
      page = behaviour.api.getPage();
      listener();
    });
  };
  const onScroll = (listener: () => void) => {
    const scrolled = viewport();
    scrolled?.addEventListener("scroll", listener, { passive: true });
    return () => scrolled?.removeEventListener("scroll", listener);
  };
  const hasSlides = () => {
    const count = behaviour.api.getPageCount();
    return count !== null;
  };
  return {
    scrollNext: () => {
      if (hasSlides()) behaviour.api.next();
    },
    scrollPrev: () => {
      if (hasSlides()) behaviour.api.previous();
    },
    scrollTo: (index) => {
      if (hasSlides()) behaviour.api.setPage(index + 1);
    },
    canScrollNext: () => hasSlides() && behaviour.api.canNext(),
    canScrollPrev: () => hasSlides() && behaviour.api.canPrevious(),
    selectedScrollSnap: () => behaviour.api.getPage() - 1,
    scrollSnapCount: () => behaviour.api.getPageCount() ?? 0,
    scrollProgress: () => behaviour.api.getProgress(),
    play: autoplay.play,
    stop: autoplay.stop,
    reset: autoplay.reset,
    isPlaying: () => behaviour.api.isPlaying(),
    timeUntilNext: autoplay.timeUntilNext,
    on: (event, listener) => {
      if (event === "select") return onSelect(listener);
      return event === "scroll" ? onScroll(listener) : autoplay.on(event, listener);
    },
  };
}
