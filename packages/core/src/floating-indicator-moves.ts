import { clippingBetween } from "#/src/floating-indicator-place.ts";

export type PlaceWatch = { readonly restart: () => void; readonly stop: () => void };

type Observers = Partial<Pick<typeof globalThis, "IntersectionObserver" | "ResizeObserver">>;

type Reported = (entry: IntersectionObserverEntry) => void;

const axes = ["across", "down"] as const;
type Axis = (typeof axes)[number];

const endless = 1_000_000;

const ratioStep = 0.0001;

function pairsOf(target: Element, parent: Element): readonly (readonly [Element, Element])[] {
  const clipping = clippingBetween(target, parent);
  const chain = [target, ...clipping];
  const pairs = chain.map((element, index) => [element, chain[index + 1] ?? parent] as const);
  return clipping.length === 0 ? pairs : [...pairs, [target, parent]];
}

function marginOf(outwards: number, size: number): string {
  return size > 0 ? `${(100 * outwards) / size}%` : `${outwards}px`;
}

function marginsPastAThirdOf(
  { rootBounds, boundingClientRect: box }: IntersectionObserverEntry,
  axis: Axis,
): string {
  const root = rootBounds ?? box;
  const top = axis === "down" ? root.top - box.top - box.height / 3 : endless;
  const left = axis === "across" ? root.left - box.left - box.width / 3 : endless;
  return [
    marginOf(top, root.height),
    marginOf(endless, root.width),
    marginOf(endless, root.height),
    marginOf(left, root.width),
  ].join(" ");
}

function watchPair(
  [element, root]: readonly [Element, Element],
  axis: Axis,
  Observer: typeof IntersectionObserver,
  look: () => void,
  restart: () => void,
): () => void {
  let current: IntersectionObserver | undefined;
  const observe = (init: IntersectionObserverInit, onUnmoved: Reported) => {
    current?.disconnect();
    const observer = new Observer(
      (entries) => {
        if (observer !== current) return;
        look();
        const entry = entries.at(-1);
        if (observer === current && entry) onUnmoved(entry);
      },
      { root, ...init },
    );
    current = observer;
    observer.observe(element);
  };
  observe({}, (unmoved) => {
    const rootMargin = marginsPastAThirdOf(unmoved, axis);
    observe({ rootMargin }, ({ intersectionRatio }) => {
      const threshold = [
        Math.max(intersectionRatio - ratioStep, 0),
        Math.min(intersectionRatio + ratioStep, 1),
      ];
      let isFirst = true;
      observe({ rootMargin, threshold }, () => {
        if (!isFirst) restart();
        isFirst = false;
      });
    });
  });
  return () => {
    current?.disconnect();
    current = undefined;
  };
}

function watchSizes(
  elements: readonly Element[],
  Observer: typeof ResizeObserver,
  look: () => void,
): readonly (() => void)[] {
  return (["border-box", "content-box"] as const).map((box) => {
    const observer = new Observer(look);
    for (const element of elements) observer.observe(element, { box });
    return () => observer.disconnect();
  });
}

export function watchPlace(
  target: Element,
  parent: Element,
  look: () => void,
): PlaceWatch | undefined {
  const view = parent.ownerDocument.defaultView;
  if (view === null) return undefined;
  const { IntersectionObserver, ResizeObserver }: Observers = view;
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
    const sizes = ResizeObserver ? watchSizes([target, parent], ResizeObserver, look) : [];
    const pairs = IntersectionObserver
      ? pairsOf(target, parent).flatMap((pair) =>
          axes.map((axis) => watchPair(pair, axis, IntersectionObserver, look, restart)),
        )
      : [];
    watching = [...sizes, ...pairs];
  };
  start();
  return { restart, stop };
}
