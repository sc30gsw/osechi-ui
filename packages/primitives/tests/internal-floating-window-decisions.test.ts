import { expect, test } from "vite-plus/test";
import {
  askedByKey,
  keptInRoom,
  movedTo,
  positionAsked,
} from "#/src/internal-floating-window-decisions.ts";

const room = {
  viewport: { width: 800, height: 600 },
  size: { width: 100, height: 50 },
  offset: 10,
  constrained: true,
};
const free = { ...room, constrained: false };
const outside = { x: -5, y: 900 };

test("keptInRoom keeps a position the offset away from each edge, and leaves one alone when not constrained", () => {
  expect(keptInRoom(outside, room)).toEqual({ x: 10, y: 540 });
  expect(keptInRoom(outside, free)).toEqual(outside);
});

test("keptInRoom keeps the near edge the offset away when the size leaves no room", () => {
  const size = { width: 900, height: 50 };

  expect(keptInRoom({ x: 0, y: 20 }, { ...room, size })).toEqual({ x: 10, y: 20 });
});

test("positionAsked takes left and top before right and bottom, and what it is not asked from the position before", () => {
  const before = { x: 1, y: 2 };

  expect(positionAsked({ left: 5, right: 6 }, before, free)).toEqual({ x: 5, y: 2 });
  expect(positionAsked({ right: 6, bottom: 7 }, before, free)).toEqual({ x: 694, y: 543 });

  const withNull: { bottom?: number } = JSON.parse('{ "bottom": null }');
  expect(positionAsked({ left: 5, ...withNull }, before, free), "null").toEqual({ x: 5, y: 2 });
});

test("movedTo moves along its axis alone", () => {
  const from = { x: 1, y: 2 };
  const asked = { x: 20, y: 40 };

  expect(movedTo(from, asked, undefined, free)).toEqual(asked);
  expect(movedTo(from, asked, "x", free)).toEqual({ x: 20, y: 2 });
  expect(movedTo(from, asked, "y", free)).toEqual({ x: 1, y: 40 });
});

test("movedTo brings the axis that does not move inside too, when the room shrank", () => {
  const small = {
    viewport: { width: 1000, height: 300 },
    size: { width: 100, height: 100 },
    offset: 0,
    constrained: true,
  };

  expect(movedTo({ x: 20, y: 500 }, { x: 30, y: 500 }, "x", small)).toEqual({ x: 30, y: 200 });
});

test("askedByKey asks for 10 pixels along an arrow, 50 with Shift, and nothing for another key", () => {
  const from = { x: 100, y: 200 };
  const alone = { altKey: false, ctrlKey: false, metaKey: false };
  const asked = (key: string, shiftKey = false) => askedByKey(from, { ...alone, key, shiftKey });

  expect(asked("ArrowLeft")).toEqual({ x: 90, y: 200 });
  expect(asked("ArrowRight", true)).toEqual({ x: 150, y: 200 });
  expect(asked("ArrowUp", true)).toEqual({ x: 100, y: 150 });
  expect(asked("ArrowDown")).toEqual({ x: 100, y: 210 });
  expect(asked("Home")).toBe(undefined);
});
