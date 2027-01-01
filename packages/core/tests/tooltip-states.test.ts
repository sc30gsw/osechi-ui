import { expect, test } from "vite-plus/test";
import {
  groupAfterClose,
  groupAfterOpen,
  groupAfterRest,
  groupAfterWait,
  type TooltipGroupState,
} from "#/src/tooltip-group-states.ts";
import { keepsTheTooltip } from "#/src/tooltip-reach.ts";

const group = (given: Partial<TooltipGroupState<string>>): TooltipGroupState<string> => ({
  current: undefined,
  waiting: [],
  warm: false,
  ...given,
});

test("a tooltip that waits again is the last of its group that waits, and there once", () => {
  const waits = groupAfterWait(group({ waiting: ["a", "b"] }), "a");
  expect(waits).toEqual(group({ waiting: ["b", "a"] }));
});

test("a tooltip that opens closes the one shown, and the ones that wait unless its own delay is over, but never itself", () => {
  const before = group({ current: "a", waiting: ["b", "c"] });
  expect(groupAfterOpen(before, "b", false)).toEqual({
    group: group({ current: "b", warm: true }),
    closes: ["a", "c"],
  });
  expect(groupAfterOpen(before, "b", true)).toEqual({
    group: group({ current: "b", waiting: ["c"], warm: true }),
    closes: ["a"],
  });
  expect(groupAfterOpen(group({ current: "a" }), "a", false).closes).toEqual([]);
});

test("a tooltip that closes leaves its group warm when it was shown, and waits no more", () => {
  const before = group({ current: "a", waiting: ["b", "c"] });
  expect(groupAfterClose(before, "a")).toEqual(group({ waiting: ["b", "c"], warm: true }));
  expect(groupAfterClose(before, "b")).toEqual(group({ current: "a", waiting: ["c"] }));
  expect(groupAfterClose(before, "d")).toBe(before);
});

test("a group that rests stays warm only while one of its tooltips is shown", () => {
  expect(groupAfterRest(group({ current: "a", warm: true })).warm).toBe(true);
  expect(groupAfterRest(group({ warm: true })).warm).toBe(false);
});

const target = { x: 100, y: 100, width: 100, height: 40 };

const places = {
  top: { panel: { x: 130, y: 40, width: 40, height: 40 }, at: (depth: number) => 100 - depth },
  bottom: { panel: { x: 130, y: 160, width: 40, height: 40 }, at: (depth: number) => 140 + depth },
  left: { panel: { x: 40, y: 110, width: 40, height: 20 }, at: (depth: number) => 100 - depth },
  right: { panel: { x: 220, y: 110, width: 40, height: 20 }, at: (depth: number) => 200 + depth },
} as const;

test.for([
  ["top", { half: [115, 185], start: [100, 200] }],
  ["bottom", { half: [115, 185], start: [100, 200] }],
  ["left", { half: [105, 135], start: [100, 140] }],
  ["right", { half: [105, 135], start: [100, 140] }],
] as const)(
  "the pointer keeps a tooltip at the %s anywhere between the facing sides of the target and the tooltip, give or take a pixel",
  ([side, { half, start }]) => {
    const { panel, at } = places[side];
    const keeps = (depth: number, place: number) => {
      const point =
        side === "top" || side === "bottom"
          ? { x: place, y: at(depth) }
          : { x: at(depth), y: place };
      return keepsTheTooltip(point, target, panel, side);
    };
    for (const [depth, [from, to]] of [
      [-1, start],
      [0, start],
      [10, half],
    ] as const) {
      const ends = [from - 2, from - 1, to + 1, to + 2].map((place) => keeps(depth, place));
      expect(ends, `${depth} pixels from the target`).toEqual([false, true, true, false]);
    }
    const middle = (start[0] + start[1]) / 2;
    expect(keeps(-2, middle), "further into the target").toBe(false);
    expect(keeps(30, middle), "on the tooltip").toBe(true);
    expect(keeps(61, middle), "at its far side").toBe(true);
    expect(keeps(62, middle), "past it").toBe(false);
  },
);

test("a tooltip that touches its target is kept along the whole side they share", () => {
  const touching = { x: 130, y: 60, width: 40, height: 40 };
  const keeps = (x: number, y = 100) => keepsTheTooltip({ x, y }, target, touching, "top");
  expect([98, 99, 150, 201, 202].map((x) => keeps(x))).toEqual([false, true, true, true, false]);
  expect([99, 101].map((y) => keeps(110, y))).toEqual([true, true]);
});

test("a pixel past the side of a tooltip a pixel away reaches no further than that side", () => {
  const near = { x: 130, y: 59, width: 40, height: 40 };
  const keeps = (x: number, y: number) => keepsTheTooltip({ x, y }, target, near, "top");
  expect([keeps(128, 98), keeps(129, 98), keeps(171, 98), keeps(172, 98)]).toEqual([
    false,
    true,
    true,
    false,
  ]);
  expect([keeps(98, 101), keeps(99, 101), keeps(201, 101), keeps(202, 101)]).toEqual([
    false,
    true,
    true,
    false,
  ]);
});
