import { createRoot, getOwner, isDisposed, untrack } from "solid-js";
import { createElementValue } from "#/src/internal-browser-value.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { viewOf } from "#/src/internal-node.ts";
import type { Scrub, ScrubSignal, ScrubStep } from "#/src/internal-scrub-decisions.ts";
import type { BrowserValue, RefSetter } from "#/src/types.ts";

export type Point = { readonly x: number; readonly y: number };

export type ScrubReturn<E extends Element> = {
  ref: RefSetter<E>;
  active: BrowserValue<boolean>;
};

export type ShouldStart = {
  /**
   * Called with the press, before anything else. Return `false` to leave the press alone: no drag
   * starts, the browser does what it does with it, and a touch scrolls the page. After a tap the
   * browser sends a `mousedown` too, so tell a finger from a mouse by more than the event's type.
   * A value that still loads throws, and no drag starts.
   */
  shouldStart?: (event: MouseEvent | TouchEvent) => boolean;
};

type ScrubWay<Call> = {
  options: ShouldStart | undefined;
  after: (scrub: Scrub, signal: ScrubSignal) => ScrubStep<Call>;
  takesTheMousePress: boolean;
  heldTouch: (event: TouchEvent) => Touch | undefined;
  givesTheReleasePoint: boolean;
};

export function pointAt(place: MouseEvent | Touch | undefined): Point | undefined {
  return place && { x: place.clientX, y: place.clientY };
}

function refuse(event: Event): void {
  if (event.cancelable) event.preventDefault();
}

function pending(
  ask: (run: () => void) => number | undefined,
  cancel: (id: number) => void,
  run: () => void,
): (isPending: boolean) => void {
  const state: { id: number | undefined } = { id: undefined };
  return (isPending) => {
    if (isPending) {
      state.id ??= ask(() => {
        state.id = undefined;
        run();
      });
      return;
    }
    if (state.id !== undefined) cancel(state.id);
    state.id = undefined;
  };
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
            unfollow: (() => void) | undefined;
          } = {
            attached: true,
            scrub: "resting",
            point: { x: 0, y: 0 },
            unfollow: undefined,
          };
          const releasePoint = (place: MouseEvent | Touch | undefined) =>
            way.givesTheReleasePoint ? pointAt(place) : undefined;
          const follow = () =>
            disposeAll([
              watchEvents(page, ["mousemove"], (event) => take("move", pointAt(event))),
              watchEvents(page, ["mouseup"], (event) => take("release", releasePoint(event))),
              watchEvents(
                page,
                ["touchmove"],
                (event) => {
                  refuse(event);
                  take("move", pointAt(way.heldTouch(event)));
                },
                { passive: false },
              ),
              watchEvents(page, ["touchend"], (event) =>
                take("release", releasePoint(event.changedTouches[0])),
              ),
              watchEvents(page, ["touchcancel"], () => take("cancel")),
              watchEvents(page, ["selectstart"], refuse),
            ]);
          const awaitFrame = pending(
            (run) => view?.requestAnimationFrame(run),
            (id) => view?.cancelAnimationFrame(id),
            () => take("frame"),
          );
          const awaitTask = pending(
            (run) => view?.setTimeout(run, 0),
            (id) => view?.clearTimeout(id),
            () => take("settle"),
          );
          const take = (signal: ScrubSignal, point?: Point) => {
            if (signal !== "disposed" && isOver()) return;
            if (point) state.point = point;
            const { scrub, calls } = way.after(state.scrub, signal);
            state.scrub = scrub;
            const isDragging = scrub === "dragging" || scrub === "waiting";
            if (isDragging) state.unfollow ??= follow();
            else {
              state.unfollow?.();
              state.unfollow = undefined;
            }
            awaitFrame(scrub === "waiting");
            awaitTask(scrub === "ending");
            deliver(isDragging);
            runEach(
              calls.map((name) => () => {
                if (state.attached && !isOver()) untrack(() => call(name, element, state.point));
              }),
            );
          };
          const mayStart = (event: MouseEvent | TouchEvent) =>
            !isOver() &&
            untrack(() => way.options?.shouldStart?.(event)) !== false &&
            state.attached;
          const stopWatching = disposeAll([
            watchEvents<Element, "mousedown">(element, ["mousedown"], (event) => {
              if (!mayStart(event)) return;
              if (way.takesTheMousePress) refuse(event);
              take("press", pointAt(event));
            }),
            watchEvents<Element, "touchstart">(
              element,
              ["touchstart"],
              (event) => {
                if (!mayStart(event)) return;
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
