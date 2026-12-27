import { expect, test } from "vite-plus/test";
import {
  dragAfter,
  type DragSignal,
  type ScrollerDrag,
} from "#/src/internal-scroller-decisions.ts";

const atRest: ScrollerDrag = { drag: "none", swallowing: false };

function after(...signals: DragSignal[]): ScrollerDrag {
  return signals.reduce(dragAfter, atRest);
}

test("a drag that moved far swallows clicks from its release until the release's task has ended", () => {
  expect(after("pressed", "movedFar")).toEqual({ drag: "far", swallowing: false });
  expect(after("pressed", "movedFar", "released")).toEqual({ drag: "none", swallowing: true });
  expect(after("pressed", "movedFar", "released", "expired")).toEqual(atRest);
});

test("a drag that did not move far, or that is dropped, swallows nothing", () => {
  expect(after("pressed", "released")).toEqual(atRest);
  expect(after("pressed", "movedFar", "dropped")).toEqual(atRest);
  expect(after("pressed", "movedFar", "dropped", "released")).toEqual(atRest);
});

test("nothing but a press starts a drag", () => {
  for (const signal of ["movedFar", "released", "dropped", "expired"] as const) {
    expect(after(signal)).toEqual(atRest);
  }
});
