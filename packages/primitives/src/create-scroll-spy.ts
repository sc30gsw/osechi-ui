import { createUniqueId, untrack } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { browserMethod } from "#/src/internal-browser-api.ts";
import { createSettledBrowserValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import { isAtTheEnd, nearestTo } from "#/src/internal-scroll-geometry.ts";
import type { BrowserValue, MaybeAccessor } from "#/src/types.ts";

export type ScrollSpyHeading = {
  /** What `getDepth` gave, by default 1 to 6 for `h1` to `h6`. */
  depth: number;
  /** What `getValue` gave, the heading's text by default. */
  value: string;
  /** The element's `id`, or a generated one that the element keeps while the owner lives and that is not written to it. */
  id: string;
  /**
   * The element now on the page: the one that was read, or, once that one is removed, the element
   * with its `id` or the one at its place among those the selector matches.
   */
  getNode: () => HTMLElement;
};

export type ScrollSpyOptions = {
  /** Which elements are headings. Default `"h1, h2, h3, h4, h5, h6"`. */
  selector?: MaybeAccessor<string | undefined>;
  /**
   * The depth of a heading, by default the number in its tag name. Give it when `selector` matches
   * other elements, whose depth is `NaN` without it.
   */
  getDepth?: (element: HTMLElement) => number;
  /** The text of a heading, by default its `textContent`. */
  getValue?: (element: HTMLElement) => string;
  /**
   * The element whose scrolls are followed, the window by default and while it is empty. Pass an
   * accessor for an element the same component renders.
   */
  scrollHost?: MaybeAccessor<HTMLElement | null | undefined>;
  /** How far from the top of the viewport a heading counts as reached, in pixels. Default `0`. */
  offset?: MaybeAccessor<number | undefined>;
};

export type ScrollSpyReturn = {
  /**
   * The index in `data` of the heading nearest to `offset`, or of the last one at the end of the
   * page. With `scrollHost`, at the end of `scrollHost`, the last one inside it. `-1` while there is
   * none.
   */
  active: BrowserValue<number>;
  data: BrowserValue<readonly ScrollSpyHeading[]>;
  /** Whether the headings have been read. */
  initialized: BrowserValue<boolean>;
  /** Reads the headings again, as after the page renders new ones. */
  reinitialize: () => void;
};

type Spied = {
  readonly active: number;
  readonly data: readonly ScrollSpyHeading[];
  readonly initialized: boolean;
};

function headingsMatching(selector: string): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(selector)];
}

function onThePage(heading: HTMLElement, selector: string, index: number): HTMLElement {
  if (heading.isConnected) return heading;
  const named = heading.id ? document.getElementById(heading.id) : null;
  return named ?? headingsMatching(selector)[index] ?? heading;
}

function lastScrolledTo(
  headings: readonly ScrollSpyHeading[],
  scrollHost: HTMLElement | undefined,
): number {
  if (scrollHost === undefined) {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    return isAtTheEnd(window.scrollY, room) ? headings.length - 1 : -1;
  }
  return isAtTheEnd(scrollHost.scrollTop, scrollHost.scrollHeight - scrollHost.clientHeight)
    ? headings.findLastIndex((heading) => scrollHost.contains(heading.getNode()))
    : -1;
}

function activeAmong(
  headings: readonly ScrollSpyHeading[],
  offset: number,
  scrollHost: HTMLElement | undefined,
): number {
  const last = lastScrolledTo(headings, scrollHost);
  if (last !== -1) return last;
  return nearestTo(
    offset,
    headings.map((heading) => heading.getNode().getBoundingClientRect().y),
  );
}

/**
 * Follows which heading of the page the user has scrolled to, for a table of contents. It reads the
 * headings that `selector` matches in the whole document once the owner's effects run, and again
 * when `selector`, `offset` or `scrollHost` changes or `reinitialize` is called. `active` is the
 * index of the heading whose top is nearest to `offset`, the later one of two as near. Once the
 * window is scrolled to its end, it is the last heading, which may never get near `offset`. Once
 * `scrollHost` is, it is the last heading inside it. It is read again at each scroll of the window or
 * of `scrollHost`. A change of the layout that scrolls nothing is not followed, so call
 * `reinitialize` after one.
 *
 * On the server, and until the headings are read, `active` is `-1`, `data` is empty and
 * `initialized` is `false`, and `reinitialize` does nothing. Once the owner is disposed nothing
 * follows a scroll and `reinitialize` does nothing.
 *
 * ```tsx
 * const spy = createScrollSpy({ selector: "h2", offset: 80 });
 * return (
 *   <For each={spy.data()}>
 *     {(heading, index) => (
 *       <button
 *         aria-current={spy.active() === index() ? "location" : undefined}
 *         onClick={() => heading.getNode().scrollIntoView()}
 *       >
 *         {heading.value}
 *       </button>
 *     )}
 *   </For>
 * );
 * ```
 */
export function createScrollSpy(options?: ScrollSpyOptions): ScrollSpyReturn {
  const generatedId = createUniqueId();
  const generated = new WeakMap<HTMLElement, string>();
  let given = 0;
  const idOf = (element: HTMLElement): string => {
    if (element.id) return element.id;
    const id = generated.get(element) ?? `${generatedId}-${given++}`;
    generated.set(element, id);
    return id;
  };
  const current: { read?: () => void } = {};
  const unread: Spied = { active: -1, data: [], initialized: false };
  const spied = createSettledBrowserValue(
    unread,
    (deliver, { selector, offset, scrollHost }) => {
      if (browserMethod(document, "querySelectorAll") === undefined) return () => undefined;
      const seen: { data: readonly ScrollSpyHeading[] } = { data: [] };
      const look = () =>
        deliver({
          active: activeAmong(seen.data, offset, scrollHost),
          data: seen.data,
          initialized: true,
        });
      const read = () => {
        seen.data = untrack(() =>
          headingsMatching(selector).map((element, index) => ({
            depth: options?.getDepth?.(element) ?? Number(element.tagName[1]),
            value: options?.getValue?.(element) ?? element.textContent,
            id: idOf(element),
            getNode: () => onThePage(element, selector, index),
          })),
        );
        look();
      };
      read();
      current.read = read;
      const stop = watchEvents<EventTarget, "scroll">(scrollHost ?? window, ["scroll"], look, {
        passive: true,
      });
      return () => {
        stop();
        current.read = undefined;
      };
    },
    () => ({
      selector: access(options?.selector) ?? "h1, h2, h3, h4, h5, h6",
      offset: access(options?.offset) ?? 0,
      scrollHost: access(options?.scrollHost) ?? undefined,
    }),
  );

  return {
    active: mapBrowserValue(spied, ({ active }) => active),
    data: mapBrowserValue(spied, ({ data }) => data),
    initialized: mapBrowserValue(spied, ({ initialized }) => initialized),
    reinitialize: () => current.read?.(),
  };
}
