import { expect, test } from "vite-plus/test";
import {
  type Headroom,
  headroomAfterScroll,
  headroomAfterShift,
  headroomAt,
  headroomCalls,
  scrolledTo,
} from "#/src/internal-scroll-decisions.ts";

const setup = { fixedAt: 0, distance: 100 };
const shown = headroomAt(0, setup);
const halfHidden = headroomAfterScroll(shown, { from: 0, to: 50 }, setup);

test("a scroll that does not change the position keeps the same place and runs no step", () => {
  const ran: string[] = [];
  const steps = {
    step: (state: string) => {
      ran.push("step");
      return state;
    },
    shift: (state: string) => {
      ran.push("shift");
      return state;
    },
  };
  const place = { y: 40, state: "kept", settling: false };

  expect(scrolledTo(place, 40, steps)).toBe(place);
  expect(ran).toEqual([]);
});

test("a settling resize shifts the state to the new position, and any other scroll steps it there", () => {
  const steps = {
    step: (state: string, move: { from: number; to: number }) =>
      `${state} stepped ${move.from} to ${move.to}`,
    shift: (state: string, y: number) => `${state} shifted to ${y}`,
  };
  const place = { y: 10, state: "it", settling: false };

  expect(scrolledTo(place, 40, steps)).toEqual({ ...place, y: 40, state: "it stepped 10 to 40" });
  expect(scrolledTo({ ...place, settling: true }, 40, steps)).toEqual({
    y: 40,
    state: "it shifted to 40",
    settling: true,
  });
});

test("a shift past the fixed zone keeps how much of the header shows, and one into it shows the header in full", () => {
  expect(halfHidden.progress).toBe(0.5);
  expect(headroomAfterShift(halfHidden, 400, setup)).toEqual(halfHidden);
  expect(headroomAfterShift(shown, 400, setup)).toEqual({ ...shown, fixed: false });
  expect(headroomAfterShift(halfHidden, 0, setup)).toEqual(shown);
});

test("a distance of zero or below hides or shows the header fully at any scroll", () => {
  for (const distance of [0, -10]) {
    const now = { fixedAt: 0, distance };
    const hidden = headroomAfterScroll(shown, { from: 0, to: 1 }, now);

    expect(hidden.progress).toBe(0);
    expect(headroomAfterScroll(hidden, { from: 9, to: 8 }, now).progress).toBe(1);
  }
});

test("a header with no state before it calls onPin and onFix in the fixed zone, and nothing past it", () => {
  const past: Headroom = headroomAt(400, setup);

  expect(headroomCalls(shown, undefined)).toEqual(["onPin", "onFix"]);
  expect(headroomCalls(past, undefined)).toEqual([]);
  expect(headroomCalls(past, shown)).toEqual(["onRelease"]);
  expect(headroomCalls(shown, shown)).toEqual([]);
});
