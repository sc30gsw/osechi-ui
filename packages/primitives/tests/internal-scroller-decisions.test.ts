import { expect, test } from "vite-plus/test";
import {
  dragAfter,
  type DragSignal,
  type ScrollerDrag,
} from "#/src/internal-scroller-decisions.ts";

const atRest: ScrollerDrag = { dragging: false, moved: false, swallowing: false };

function after(...signals: DragSignal[]): ScrollerDrag {
  return signals.reduce(dragAfter, atRest);
}

test("a drag that moved far and ends swallows the next click, once", () => {
  expect(after("pressed", "movedFar")).toEqual({ dragging: true, moved: true, swallowing: false });
  expect(after("pressed", "movedFar", "released")).toEqual({ ...atRest, swallowing: true });
  expect(after("pressed", "movedFar", "released", "clicked")).toEqual(atRest);
});

test("a drag that leaves swallows no click until it is let go of inside", () => {
  expect(after("pressed", "movedFar", "left").swallowing).toBe(false);
  expect(after("pressed", "movedFar", "left", "released")).toEqual({ ...atRest, swallowing: true });
});

test("a click that never came is swallowed no more", () => {
  expect(after("pressed", "movedFar", "released", "expired")).toEqual(atRest);
});

test.each<DragSignal>(["pressed", "refused"])(
  "a press that is %s forgets a click still to swallow, and a drag that left",
  (press) => {
    expect(after("pressed", "movedFar", "released", press).swallowing).toBe(false);
    expect(after("pressed", "movedFar", "left", press, "released").swallowing).toBe(false);
  },
);

test("nothing but a press starts a drag", () => {
  for (const signal of ["refused", "movedFar", "released", "left", "clicked", "expired"] as const) {
    expect(after(signal)).toEqual(atRest);
  }
});
