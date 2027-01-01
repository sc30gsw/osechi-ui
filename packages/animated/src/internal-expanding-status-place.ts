type Sides = { readonly left: number; readonly right: number };

export type PlaceOnScreen = Sides & { readonly screenWidth: number };

const margin = 8;

export function shiftOntoTheScreen(width: number, place: PlaceOnScreen): number {
  const start = (place.left + place.right - width) / 2;
  const pastTheEnd = Math.max(0, start + width - (place.screenWidth - margin));
  return Math.max(margin - start, -pastTheEnd);
}

const isSamePlace = (one: DOMRectReadOnly | undefined, other: DOMRectReadOnly) =>
  one !== undefined &&
  one.left === other.left &&
  one.top === other.top &&
  one.right === other.right &&
  one.bottom === other.bottom;

export function watchPlaceOnScreen(
  element: Element,
  report: (place: PlaceOnScreen) => void,
): () => void {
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
        report({ left: now.left, right: now.right, screenWidth: page().clientWidth });
        const isOnScreen = entry.intersectionRatio > 0;
        if (!isOnScreen && place === undefined) return;
        if (isSamePlace(place, now) && entry.intersectionRatio === threshold) return;
        if (isOnScreen) watchFrom(now, entry.intersectionRatio);
        else watchFrom();
      },
      { rootMargin: insets.map((inset) => `${-Math.floor(inset)}px`).join(" "), threshold },
    );
    observer.observe(element);
  };
  watchFrom();
  return () => observer?.disconnect();
}
