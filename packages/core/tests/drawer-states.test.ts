import { expect, test } from "vite-plus/test";
import { swipeEnd, swipeMoved, swipeStart } from "#/src/drawer-states.ts";

test.each([
  { toward: 7, across: 0, canGrow: false, start: "starts" },
  { toward: 6, across: 0, canGrow: false, start: "waits" },
  { toward: 7, across: 6, canGrow: false, start: "starts" },
  { toward: 7, across: 7, canGrow: false, start: "waits" },
  { toward: 7, across: 8, canGrow: false, start: "gives-up" },
  { toward: 0, across: 6, canGrow: false, start: "waits" },
  { toward: 3, across: 5, canGrow: false, start: "waits" },
  { toward: -7, across: 0, canGrow: false, start: "waits" },
  { toward: -7, across: 0, canGrow: true, start: "starts" },
])(
  "a finger that went $toward towards the edge and $across beside it $start, with canGrow $canGrow",
  ({ toward, across, canGrow, start }) => {
    expect(swipeStart(toward, across, canGrow)).toBe(start);
  },
);

test("two moves at the same time keep the speed of the first", () => {
  const first = swipeMoved({ offset: 5, at: 10, speed: 0 }, 0, 25, 20);
  expect(first).toEqual({ offset: 25, at: 20, speed: 2 });
  expect(swipeMoved(first, 0, 35, 20)).toEqual({ offset: 35, at: 20, speed: 2 });
});

const closes = { closes: true };
const stays = { closes: false, rest: 0, snapPoint: undefined };
const withoutPoints = { size: 400, threshold: 0.5, snapPoints: undefined };

test.each([
  { says: "at the threshold", last: { offset: 200, speed: 0 }, ends: closes },
  { says: "just before it", last: { offset: 199, speed: 0 }, ends: stays },
  { says: "in a flick of the least speed", last: { offset: 20, speed: 0.5 }, ends: closes },
  { says: "slower than a flick", last: { offset: 20, speed: 0.49 }, ends: stays },
  { says: "in a flick back at its rest", last: { offset: 0, speed: 1 }, ends: stays },
])("a Drawer let go $says ends as it should", ({ last, ends }) => {
  expect(swipeEnd({ ...last, at: 0 }, 0, withoutPoints)).toEqual(ends);
  expect(swipeEnd({ ...last, at: 0 }, 0, { ...withoutPoints, snapPoints: [] })).toEqual(ends);
});

test("a flick counts for 100 ms after the last move", () => {
  const last = { offset: 20, at: 50, speed: 1 };
  expect(swipeEnd(last, 150, withoutPoints)).toEqual(closes);
  expect(swipeEnd(last, 151, withoutPoints)).toEqual(stays);
});

const withPoints = { size: 400, threshold: 0.5, snapPoints: [1, 0.5] } as const;
const atHalf = { closes: false, rest: 200, snapPoint: 0.5 };

test.each([
  { says: "halfway between two points", last: { offset: 100, speed: 0 }, ends: atHalf },
  {
    says: "nearer the larger one",
    last: { offset: 99, speed: 0 },
    ends: { closes: false, rest: 0, snapPoint: 1 },
  },
  {
    says: "in a flick that carries it past the lowest",
    last: { offset: 160, speed: 0.5 },
    ends: closes,
  },
  {
    says: "in a flick that carries it to the lowest",
    last: { offset: 150, speed: 0.5 },
    ends: atHalf,
  },
  { says: "slowly past the lowest", last: { offset: 300, speed: 0 }, ends: atHalf },
  { says: "slowly past its threshold", last: { offset: 301, speed: 0 }, ends: closes },
])("a Drawer with snap points let go $says ends as it should", ({ last, ends }) => {
  expect(swipeEnd({ ...last, at: 0 }, 0, withPoints)).toEqual(ends);
});

test("a Drawer whose size is not known yet stays open", () => {
  expect(swipeEnd({ offset: 10, at: 0, speed: 1 }, 0, { ...withPoints, size: 0 }).closes).toBe(
    false,
  );
});
