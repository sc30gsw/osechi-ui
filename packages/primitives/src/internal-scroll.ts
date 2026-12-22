import { lookUp } from "#/src/internal-browser-api.ts";
import { type BrowserCallback, createBrowserValue } from "#/src/internal-browser-value.ts";
import type { LiveConfig } from "#/src/internal-equal.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import { scrolledTo, type ScrollMove, type ScrollPlace } from "#/src/internal-scroll-decisions.ts";
import type { BrowserValue } from "#/src/types.ts";

export const resizeSettleMs = 300;

type ScrollFoldOptions<S, C = undefined> = {
  loadingValue: S;
  shift?: BrowserCallback<[state: S, y: number, config: C], S>;
  onChange?: (current: S, previous: S | undefined) => void;
};

function verticalScroll(): number {
  return lookUp(window, "scrollY") || document.documentElement.scrollTop;
}

export function createScrollFold<S>(
  start: BrowserCallback<[y: number], S>,
  step: BrowserCallback<[state: S, move: ScrollMove], S>,
  options: ScrollFoldOptions<S>,
): BrowserValue<S>;
export function createScrollFold<S, C>(
  start: BrowserCallback<[y: number, config: C], S>,
  step: BrowserCallback<[state: S, move: ScrollMove, config: C], S>,
  options: ScrollFoldOptions<S, C> & { config: LiveConfig<C> },
): BrowserValue<S>;
export function createScrollFold<S, C>(
  start: BrowserCallback<[y: number, config: C | undefined], S>,
  step: BrowserCallback<[state: S, move: ScrollMove, config: C | undefined], S>,
  options: ScrollFoldOptions<S, C | undefined> & { config?: LiveConfig<C> },
): BrowserValue<S> {
  const shift = options.shift ?? ((state: S) => state);
  return createBrowserValue<S, C | undefined>(
    (deliver, keep, config) => {
      const y = verticalScroll();
      const fold: { place: ScrollPlace<S>; timer: ReturnType<typeof setTimeout> | undefined } = {
        place: { y, state: start(y, config), settling: false },
        timer: undefined,
      };
      const steps = {
        step: (state: S, move: ScrollMove) => step(state, move, config),
        shift: (state: S, to: number) => shift(state, to, config),
      };
      const follow = () => {
        fold.place = scrolledTo(fold.place, verticalScroll(), steps);
        deliver(fold.place.state);
      };
      deliver(fold.place.state);
      keep(watchEvents(window, ["scroll"], follow, { passive: true }));
      keep(
        watchEvents(
          window,
          ["resize"],
          () => {
            clearTimeout(fold.timer);
            fold.place = { ...fold.place, settling: true };
            fold.timer = setTimeout(() => {
              follow();
              fold.place = { ...fold.place, settling: false };
            }, resizeSettleMs);
          },
          { passive: true },
        ),
      );
      keep(() => clearTimeout(fold.timer));
    },
    {
      loadingValue: options.loadingValue,
      config: () => options.config?.(),
      onChange: (current, previous) => options.onChange?.(current, previous),
    },
  );
}
