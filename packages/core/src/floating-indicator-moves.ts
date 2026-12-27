import { clippingBetween } from "#/src/floating-indicator-place.ts";

type Reported = (entry: IntersectionObserverEntry) => void;

const ratioStep = 0.0001;

function pairsOf(target: Element, parent: Element): readonly (readonly [Element, Element])[] {
  const clipping = clippingBetween(target, parent);
  const chain = [target, ...clipping];
  const pairs = chain.map((element, index) => [element, chain[index + 1] ?? parent] as const);
  return clipping.length === 0 ? pairs : [...pairs, [target, parent]];
}

function marginOf(gap: number, size: number): string {
  return size > 0 ? `${(-100 * gap) / size}%` : `${-gap}px`;
}

function marginsAround({ rootBounds, boundingClientRect: box }: IntersectionObserverEntry): string {
  const root = rootBounds ?? box;
  return [
    marginOf(box.top + box.height / 3 - root.top, root.height),
    marginOf(root.right - box.right - box.width, root.width),
    marginOf(root.bottom - box.bottom - box.height, root.height),
    marginOf(box.left + box.width / 3 - root.left, root.width),
  ].join(" ");
}

function watchPair(
  [element, root]: readonly [Element, Element],
  view: typeof globalThis,
  follow: () => boolean,
  restart: () => void,
): () => void {
  let observer: IntersectionObserver | undefined;
  const observe = (init: IntersectionObserverInit, onFirst?: Reported) => {
    observer?.disconnect();
    let isFirst = true;
    observer = new view.IntersectionObserver(
      (entries) => {
        const hasMoved = follow();
        const entry = entries.at(-1);
        if (hasMoved || !isFirst) restart();
        else if (entry) onFirst?.(entry);
        isFirst = false;
      },
      { root, ...init },
    );
    observer.observe(element);
  };
  observe({}, (unmoved) => {
    const rootMargin = marginsAround(unmoved);
    observe({ rootMargin }, ({ intersectionRatio }) => {
      const threshold = [
        Math.max(intersectionRatio - ratioStep, 0),
        Math.min(intersectionRatio + ratioStep, 1),
      ];
      observe({ rootMargin, threshold });
    });
  });
  return () => observer?.disconnect();
}

export function watchPlace(target: Element, parent: Element, follow: () => boolean): () => void {
  const view = parent.ownerDocument.defaultView;
  if (view === null) return () => undefined;
  let watching: readonly (() => void)[] = [];
  let frame = 0;
  const stop = () => {
    view.cancelAnimationFrame(frame);
    for (const each of watching) each();
    watching = [];
  };
  const restart = () => {
    stop();
    frame = view.requestAnimationFrame(start);
  };
  const start = () => {
    const sizes = (["border-box", "content-box"] as const).map((box) => {
      const observer = new view.ResizeObserver(() => {
        if (follow()) restart();
      });
      for (const element of [target, parent]) observer.observe(element, { box });
      return () => observer.disconnect();
    });
    const pairs = pairsOf(target, parent).map((pair) => watchPair(pair, view, follow, restart));
    watching = [...sizes, ...pairs];
  };
  start();
  return stop;
}
