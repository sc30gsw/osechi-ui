import { type Accessor, createMemo } from "solid-js";
import { access, optionIfLoaded } from "#/src/internal-access.ts";
import { createControllable } from "#/src/internal-controllable.ts";
import { sameItems } from "#/src/internal-equal.ts";
import { firstPageOf, lastPageOf, pagesAround, pageWithin } from "#/src/internal-pages.ts";
import type { MaybeAccessor, ReadOnce } from "#/src/types.ts";

/** A page number, or `"dots"` where pages are left out. */
export type PaginationItem = number | "dots";

export type PaginationOptions = {
  /** The last page. A fraction is cut off, and `NaN` or one below `startValue` counts as `startValue`. */
  total: MaybeAccessor<number>;
  /** How many pages to show on each side of the active one. Default `1`. */
  siblings?: MaybeAccessor<number | undefined>;
  /** How many pages to show at each end. Default `1`. */
  boundaries?: MaybeAccessor<number | undefined>;
  /** The first page. Default `1`, which is also the lowest. */
  startValue?: MaybeAccessor<number | undefined>;
  /** The first active page while uncontrolled. Default `startValue`. */
  initialPage?: ReadOnce<number | undefined>;
  /** While it reads anything but `undefined`, the pagination is controlled and this is its page. */
  page?: Accessor<number | undefined>;
  /** Called with the requested page, already within the first and the last one. */
  onChange?: (page: number) => void;
};

export type PaginationReturn = {
  /** The page numbers to show, in order, with `"dots"` for each run left out. */
  readonly range: Accessor<PaginationItem[]>;
  readonly active: Accessor<number>;
  /** The `total` option as it reads now, which may be `NaN`, a fraction or below `startValue`. */
  readonly total: Accessor<number>;
  /** The first page: the `startValue` option cut to a whole number of at least `1`. */
  readonly startValue: Accessor<number>;
  /** Asks for a page. One outside the pages asks for the nearest. */
  readonly setPage: (page: number) => void;
  readonly next: () => void;
  readonly previous: () => void;
  readonly first: () => void;
  readonly last: () => void;
};

/**
 * The state of a pagination: the active page, the page numbers to show around it, and the moves
 * between pages. `range` keeps its length while the active page moves, and never puts dots in place
 * of a single page.
 *
 * It is controlled while `page` reads anything but `undefined`. Then a request writes nothing and
 * calls `onChange`, so the consumer decides. Pass the accessor itself, `() => props.page`. While
 * uncontrolled, a request writes the page, then calls `onChange`, and one for the active page
 * writes nothing and calls nothing. Each request decides on the page staged by the requests before
 * it in the same tick, so `next()` twice moves two pages, and a request that repeats the one before
 * it in the same tick calls nothing. While an update waits for data and the old page still shows, a
 * request decides on the page that update asks for. A later change of `total` or `startValue` does
 * not move the active page.
 *
 * While `total`, `page` or the option that gives the first active page loads, a request throws
 * Solid's `NotReadyError` and changes nothing. A request made while only `startValue` loads takes its
 * default. Once the owner is disposed, a request does nothing.
 *
 * ```tsx
 * const pages = createPagination({ total: () => props.pages, siblings: 2 });
 * return (
 *   <For each={pages.range()}>
 *     {(item) =>
 *       item === "dots" ? <span>…</span> : <button onClick={() => pages.setPage(item)}>{item}</button>
 *     }
 *   </For>
 * );
 * ```
 */
export function createPagination(options: PaginationOptions): PaginationReturn {
  const start = () => firstPageOf(access(options.startValue) ?? 1);
  const end = () => lastPageOf(access(options.total), start());
  const { shown: active, request } = createControllable<number>({
    value: () => options.page?.(),
    first: () => access(options.initialPage) ?? start(),
    onChange: (page) => options.onChange?.(page),
  });
  const goTo = (decide: (staged: number, first: number, last: number) => number) =>
    request((staged) => {
      const first = firstPageOf(optionIfLoaded(() => options.startValue) ?? 1);
      const last = lastPageOf(access(options.total), first);
      return pageWithin(decide(staged, first, last), first, last);
    });
  return {
    range: createMemo(
      () =>
        pagesAround(active(), {
          start: start(),
          end: end(),
          siblings: access(options.siblings) ?? 1,
          boundaries: access(options.boundaries) ?? 1,
        }),
      { equals: sameItems },
    ),
    active,
    total: () => access(options.total),
    startValue: start,
    setPage: (page) => goTo(() => page),
    next: () => goTo((staged) => staged + 1),
    previous: () => goTo((staged) => staged - 1),
    first: () => goTo((_, first) => first),
    last: () => goTo((_, __, last) => last),
  };
}
