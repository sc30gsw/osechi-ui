import { access } from "#/src/internal-access.ts";
import { mapBrowserValue } from "#/src/internal-browser-value.ts";
import { createScrollFold } from "#/src/internal-scroll.ts";
import {
  type Headroom,
  headroomAfterScroll,
  headroomAfterShift,
  headroomAt,
  headroomCalls,
  type HeadroomSetup,
} from "#/src/internal-scroll-decisions.ts";
import type { BrowserValue, MaybeAccessor } from "#/src/types.ts";

export type HeadroomOptions = {
  /** The scroll position, in pixels, at or above which the element is fixed. Default `0`. */
  fixedAt?: MaybeAccessor<number>;
  /**
   * How many pixels of scrolling reveal or hide the element fully. Default `100`. At `0` or below,
   * any scroll past `fixedAt` reveals or hides it fully.
   */
  scrollDistance?: MaybeAccessor<number>;
  /** Called when the position enters the fixed zone, or the scroll turns up outside it. */
  onPin?: () => void;
  /** Called when the scroll position enters the fixed zone. */
  onFix?: () => void;
  /** Called when the scroll turns down outside the fixed zone. */
  onRelease?: () => void;
};

export type HeadroomReturn = {
  pinned: BrowserValue<boolean>;
  scrollProgress: BrowserValue<number>;
};

const shownWhileLoading: Headroom = Object.freeze({
  progress: 1,
  fixed: true,
  pinnedByDirection: true,
});

/**
 * The state of a header that hides as the page scrolls down and comes back as it scrolls up.
 *
 * `scrollProgress` is how much of the element shows, from `1`, all of it, to `0`, none. At or
 * above `fixedAt` it is `1`. Past it, each scroll down lowers it, and each scroll up raises it, by
 * the distance scrolled divided by `scrollDistance`, within `0` and `1`, so with the defaults a
 * scroll from the top to 50 shows half and one to 100 none, and a scroll back up shows it again
 * from where it was. A page already scrolled past `fixedAt` when it goes live starts at `0`.
 * `pinned` is whether `scrollProgress` is above `0`. Their loading values are `true` and `1`.
 * Scroll positions, and the time a resize takes to settle, are read as `createScrollDirection`
 * reads them. Until a resize settles, a scroll changes `scrollProgress` only when it enters the
 * fixed zone, which shows the whole element.
 *
 * `onPin` and `onRelease` follow the direction rather than `scrollProgress`: entering the fixed
 * zone, or scrolling up outside it, calls `onPin`, and scrolling down outside it calls
 * `onRelease`, each once until the other, and never while the scroll goes the other way. `onFix`
 * is called when the position enters the fixed zone. When the page goes live in the fixed zone,
 * `onPin` and `onFix` are called; one that hydrates calls them for the live position only. They
 * run after Solid applies the change, and each is read when it is called. A change of `fixedAt` or
 * `scrollDistance` to a different value starts over from the current position, as a page that
 * goes live there does.
 *
 * ```tsx
 * const headroom = createHeadroom({ fixedAt: 120 });
 * return <header style={{ translate: `0 ${(headroom.scrollProgress() - 1) * 100}%` }} />;
 * ```
 */
export function createHeadroom(options?: HeadroomOptions): HeadroomReturn {
  const state = createScrollFold<Headroom, HeadroomSetup>(headroomAt, headroomAfterScroll, {
    loadingValue: shownWhileLoading,
    shift: headroomAfterShift,
    config: () => ({
      fixedAt: access(options?.fixedAt ?? 0),
      distance: access(options?.scrollDistance ?? 100),
    }),
    onChange: (current, previous) => {
      for (const name of headroomCalls(current, previous)) options?.[name]?.();
    },
  });
  return {
    pinned: mapBrowserValue(state, ({ progress }) => progress > 0),
    scrollProgress: mapBrowserValue(state, ({ progress }) => progress),
  };
}
