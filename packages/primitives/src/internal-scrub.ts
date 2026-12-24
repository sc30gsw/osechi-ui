import { createRoot, getOwner, isDisposed, untrack } from "solid-js";
import { createElementValue } from "#/src/internal-browser-value.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { viewOf } from "#/src/internal-node.ts";
import {
  resting,
  type Scrub,
  type ScrubSignal,
  type ScrubStep,
} from "#/src/internal-scrub-decisions.ts";
import type { BrowserValue, RefSetter } from "#/src/types.ts";

export type Point = { readonly x: number; readonly y: number };

export type ScrubReturn<E extends Element> = {
  ref: RefSetter<E>;
  active: BrowserValue<boolean>;
};

type ScrubWay<Call> = {
  after: (scrub: Scrub, signal: ScrubSignal) => ScrubStep<Call>;
  takesTheMousePress: boolean;
  heldTouch: (event: TouchEvent) => Touch | undefined;
  releasedAt: (event: MouseEvent | TouchEvent) => Point | undefined;
};

export function clamped(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function pointAt(place: MouseEvent | Touch | undefined): Point | undefined {
  return place && { x: place.clientX, y: place.clientY };
}

function refuse(event: Event): void {
  if (event.cancelable) event.preventDefault();
}

function runEach(runs: readonly (() => void)[]): void {
  const thrown: { first?: { error: unknown } } = {};
  for (const run of runs) {
    try {
      run();
    } catch (error) {
      if (thrown.first) reportError(error);
      else thrown.first = { error };
    }
  }
  if (thrown.first) throw thrown.first.error;
}

export function createScrub<E extends Element, Call>(
  way: ScrubWay<Call>,
  call: (name: Call, element: E, point: Point) => void,
): ScrubReturn<E> {
  return createRoot(
    () => {
      const scope = getOwner();
      const isOver = () => scope !== null && isDisposed(scope);
      const [ref, active] = createElementValue<E, boolean>(
        false,
        () => false,
        (element, deliver) => {
          const page = element.ownerDocument;
          const view = viewOf(element);
          const state: {
            attached: boolean;
            scrub: Scrub;
            point: Point;
            frame: number | undefined;
            timer: number | undefined;
            unfollow: (() => void) | undefined;
          } = {
            attached: true,
            scrub: resting,
            point: { x: 0, y: 0 },
            frame: undefined,
            timer: undefined,
            unfollow: undefined,
          };
          const follow = () =>
            disposeAll([
              watchEvents(page, ["mousemove"], (event) => take("move", pointAt(event))),
              watchEvents(page, ["mouseup"], (event) => take("release", way.releasedAt(event))),
              watchEvents(
                page,
                ["touchmove"],
                (event) => {
                  refuse(event);
                  take("move", pointAt(way.heldTouch(event)));
                },
                { passive: false },
              ),
              watchEvents(page, ["touchend"], (event) => take("release", way.releasedAt(event))),
              watchEvents(page, ["touchcancel"], () => take("cancel")),
              watchEvents(page, ["selectstart"], refuse),
            ]);
          const schedule = () => {
            const { active: isActive, waiting, ending } = state.scrub;
            if (isActive) state.unfollow ??= follow();
            else {
              state.unfollow?.();
              state.unfollow = undefined;
            }
            if (waiting) {
              state.frame ??= view?.requestAnimationFrame(() => {
                state.frame = undefined;
                take("frame");
              });
            } else if (state.frame !== undefined) {
              view?.cancelAnimationFrame(state.frame);
              state.frame = undefined;
            }
            if (ending) {
              state.timer ??= view?.setTimeout(() => {
                state.timer = undefined;
                take("settle");
              }, 0);
            } else if (state.timer !== undefined) {
              view?.clearTimeout(state.timer);
              state.timer = undefined;
            }
          };
          const take = (signal: ScrubSignal, point?: Point) => {
            if (signal !== "disposed" && isOver()) return;
            if (point) state.point = point;
            const { scrub, calls } = way.after(state.scrub, signal);
            state.scrub = scrub;
            schedule();
            deliver(scrub.active);
            runEach(
              calls.map((name) => () => {
                if (state.attached && !isOver()) untrack(() => call(name, element, state.point));
              }),
            );
          };
          const stopWatching = disposeAll([
            watchEvents<Element, "mousedown">(element, ["mousedown"], (event) => {
              if (way.takesTheMousePress) refuse(event);
              take("press", pointAt(event));
            }),
            watchEvents<Element, "touchstart">(
              element,
              ["touchstart"],
              (event) => {
                refuse(event);
                take("press", pointAt(way.heldTouch(event)));
              },
              { passive: false },
            ),
          ]);
          return () => {
            stopWatching();
            try {
              take(isOver() ? "disposed" : "gone");
            } finally {
              state.attached = false;
            }
          };
        },
      );
      return { ref, active };
    },
    { transparent: true },
  );
}
