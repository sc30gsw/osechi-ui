import type { Behaviour, carousel } from "@osechi/core/authoring";
import { untrack } from "solid-js";
import type { CarouselApi } from "#/src/types.ts";

export function carouselApiOf(
  behaviour: Pick<Behaviour<typeof carousel>, "api" | "subscribe">,
  viewport: () => HTMLElement | undefined,
  rotates: () => boolean,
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
  const hasSlides = () => behaviour.api.getPageCount() !== null;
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
    play: () => {
      if (untrack(rotates)) behaviour.api.setPlaying(true);
    },
    stop: () => {
      behaviour.api.setPlaying(false);
    },
    isPlaying: () => behaviour.api.isPlaying(),
    on: (event, listener) => (event === "select" ? onSelect(listener) : onScroll(listener)),
  };
}
