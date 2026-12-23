import { expect, test } from "vite-plus/test";
import { dragAfter, type DragSignal, type DragState } from "#/src/internal-scroller-decisions.ts";

const atRest: DragState = { dragging: false, moved: false, swallowing: false };

function after(...signals: DragSignal[]): DragState {
  return signals.reduce(dragAfter, atRest);
}

test("a drag that moved far and ends swallows the next click, once", () => {
  expect(after("pressed", "movedFar")).toEqual({ dragging: true, moved: true, swallowing: false });
  expect(after("pressed", "movedFar", "released")).toEqual({ ...atRest, swallowing: true });
  expect(after("pressed", "movedFar", "released", "clicked")).toEqual(atRest);
});

test("a drag that leaves and is let go of inside swallows the next click too", () => {
  expect(after("pressed", "movedFar", "left", "released")).toEqual({ ...atRest, swallowing: true });
});

test.each<DragSignal>(["pressed", "refused"])(
  "a press that is %s forgets a click still to swallow",
  (press) => {
    expect(after("pressed", "movedFar", "left", press).swallowing).toBe(false);
  },
);

test("nothing but a press starts a drag", () => {
  for (const signal of ["refused", "movedFar", "released", "left", "clicked"] as const) {
    expect(after(signal)).toEqual(atRest);
  }
});
