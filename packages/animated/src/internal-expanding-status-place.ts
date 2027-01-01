import { createBorderBox, createPresence } from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";

type PlaceOnScreen = {
  readonly left: number;
  readonly right: number;
  readonly screenWidth: number;
  readonly scale: number;
};

const margin = 8;

function shiftOntoTheScreen(ownWidth: number, place: PlaceOnScreen): number {
  const width = ownWidth * place.scale;
  const start = (place.left + place.right - width) / 2;
  const pastTheEnd = Math.max(0, start + width - (place.screenWidth - margin));
  return Math.max(margin - start, -pastTheEnd) / place.scale;
}

function scaleOf(element: Element, shownWidth: number): number {
  const scale = shownWidth / parseFloat(getComputedStyle(element).width);
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

const isSamePlace = (one: DOMRectReadOnly | undefined, other: DOMRectReadOnly) =>
  one !== undefined &&
  one.left === other.left &&
  one.top === other.top &&
  one.right === other.right &&
  one.bottom === other.bottom;

function watchPlaceOnScreen(element: Element, report: (place: PlaceOnScreen) => void): () => void {
  const page = () => element.ownerDocument.documentElement;
  let observer: IntersectionObserver | undefined;
  const watchFrom = (place?: DOMRectReadOnly, threshold = 0) => {
    observer?.disconnect();
    const insets =
      place === undefined
        ? [0]
        : [
            place.top,
            page().clientWidth - place.right,
            page().clientHeight - place.bottom,
            place.left,
          ];
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (entry === undefined) return;
        const now = entry.boundingClientRect;
        report({
          left: now.left,
          right: now.right,
          screenWidth: page().clientWidth,
          scale: scaleOf(element, now.width),
        });
        const isOnScreen = entry.intersectionRatio > 0;
        if (!isOnScreen && place === undefined) return;
        if (isSamePlace(place, now) && entry.intersectionRatio === threshold) return;
        if (isOnScreen) watchFrom(now, entry.intersectionRatio);
        else watchFrom();
      },
      {
        root: element.ownerDocument,
        rootMargin: insets.map((inset) => `${-Math.floor(inset)}px`).join(" "),
        threshold,
      },
    );
    observer.observe(element);
  };
  watchFrom();
  const resized = new AbortController();
  element.ownerDocument.defaultView?.addEventListener("resize", () => watchFrom(), resized);
  return () => {
    resized.abort();
    observer?.disconnect();
  };
}

const pixels = (length: number) => `${length}px`;

type Box = { readonly width: number; readonly height: number };

function createLastBox(keeps: () => boolean) {
  const { ref, width, height } = createBorderBox();
  const box = createMemo<Box | undefined>((last) => {
    const now = { width: width(), height: height() };
    if (now.width > 0) return now;
    return keeps() ? last : undefined;
  });
  return { ref, box };
}

export function createStatusSize(isOpened: Accessor<boolean>) {
  const [status, setStatus] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const cards = createPresence();
  const waitsForTheCard = () => isOpened() && cards.isPresent();
  const closed = createLastBox(() => true);
  const card = createLastBox(waitsForTheCard);
  const [place, setPlace] = createSignal<PlaceOnScreen | undefined>(undefined);
  createEffect(
    () => (isOpened() ? { element: status(), size: closed.box() } : undefined),
    (open) =>
      open?.element === undefined ? undefined : watchPlaceOnScreen(open.element, setPlace),
  );
  const shownCard = () => (isOpened() ? card.box() : undefined);
  const style = createMemo<JSX.CSSProperties | undefined>((was) => {
    const small = closed.box();
    const large = shownCard();
    const from = place();
    const isReady = was !== undefined || !waitsForTheCard() || (large && from) !== undefined;
    if (small === undefined || !isReady) return undefined;
    const shown = large ?? small;
    return {
      "--expanding-status-closed-height": pixels(small.height),
      "--expanding-status-closed-width": pixels(small.width),
      "--expanding-status-shift": pixels(large && from ? shiftOntoTheScreen(large.width, from) : 0),
      "--expanding-status-shown-height": pixels(shown.height),
      "--expanding-status-shown-width": pixels(shown.width),
    };
  });
  return {
    setStatus: (element: HTMLElement) => {
      setStatus(element);
    },
    setSummary: closed.ref,
    setDetails: card.ref,
    holdCard: cards.join,
    isMeasured: () => Boolean(style()),
    showsCard: () => Boolean(shownCard()),
    style: () => style() ?? {},
  };
}
