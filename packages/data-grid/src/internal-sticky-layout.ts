import { type Accessor, createEffect, createSignal } from "solid-js";

type StickyLayout = {
  readonly start: boolean;
  readonly end: boolean;
  readonly head: number;
  readonly top: number;
  readonly bottom: number;
};

type Section = "head" | "top" | "bottom";

type StickyLayoutOptions = {
  readonly isNeeded: Accessor<boolean>;
  readonly region: () => HTMLTableElement | undefined;
  readonly viewport: () => HTMLElement | undefined;
  readonly sections: Accessor<unknown>;
};

const atRest = { start: false, end: false, head: 0, top: 0, bottom: 0 } as const;

const tolerance = 1;

function sectionsOf(region: HTMLTableElement): Map<Element, Section> {
  const pinned = Array.from(region.tBodies).flatMap((body): [Element, Section][] => {
    const side = body.dataset["pinned"];
    return side === "top" || side === "bottom" ? [[body, side]] : [];
  });
  return new Map([...(region.tHead ? [[region.tHead, "head"] as const] : []), ...pinned]);
}

function isSame(one: StickyLayout, other: StickyLayout): boolean {
  return (
    one.start === other.start &&
    one.end === other.end &&
    one.head === other.head &&
    one.top === other.top &&
    one.bottom === other.bottom
  );
}

export function createStickyLayout(options: StickyLayoutOptions): Accessor<StickyLayout> {
  const [layout, setLayout] = createSignal<StickyLayout>(atRest, { equals: isSame });
  createEffect(
    () => ({ isNeeded: options.isNeeded(), sections: options.sections() }),
    ({ isNeeded }) => {
      const region = options.region();
      const viewport = options.viewport();
      if (!isNeeded || !region || !viewport) return undefined;
      const sections = sectionsOf(region);
      const heights = { head: 0, top: 0, bottom: 0 };
      const look = () => {
        const scrolled = Math.abs(viewport.scrollLeft);
        const room = viewport.scrollWidth - viewport.clientWidth;
        setLayout({ ...heights, start: scrolled >= tolerance, end: room - scrolled >= tolerance });
      };
      const sizes = new ResizeObserver((entries) => {
        for (const { target, borderBoxSize } of entries) {
          const section = sections.get(target);
          if (section) heights[section] = borderBoxSize[0]?.blockSize ?? 0;
        }
        look();
      });
      for (const element of [viewport, region, ...sections.keys()])
        sizes.observe(element, { box: "border-box" });
      viewport.addEventListener("scroll", look, { passive: true });
      return () => {
        sizes.disconnect();
        viewport.removeEventListener("scroll", look);
        setLayout(atRest);
      };
    },
  );
  return layout;
}
