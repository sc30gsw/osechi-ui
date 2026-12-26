import { expect, test } from "vite-plus/test";
import { draggedTo, keptInRoom, positionAsked } from "#/src/internal-floating-window-decisions.ts";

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

test("keptInRoom keeps the far edge inside when the size leaves no room", () => {
  const size = { width: 900, height: 50 };

  expect(keptInRoom({ x: 0, y: 20 }, { ...room, size })).toEqual({ x: -110, y: 20 });
});

test("positionAsked takes left and top before right and bottom, and what it is not asked from the position before", () => {
  const before = { x: 1, y: 2 };

  expect(positionAsked({ left: 5, right: 6 }, before, free)).toEqual({ x: 5, y: 2 });
  expect(positionAsked({ right: 6, bottom: 7 }, before, free)).toEqual({ x: 694, y: 543 });
});

test("draggedTo keeps the point that was grabbed under the pointer, along its axis", () => {
  const grab = { position: { x: 1, y: 2 }, hold: { x: 5, y: 5 } };
  const pointer = { x: 25, y: 45 };

  expect(draggedTo(grab, pointer, undefined, free)).toEqual({ x: 20, y: 40 });
  expect(draggedTo(grab, pointer, "x", free)).toEqual({ x: 20, y: 2 });
  expect(draggedTo(grab, pointer, "y", free)).toEqual({ x: 1, y: 40 });
});

test("draggedTo brings the axis a drag holds inside too, when the room shrank", () => {
  const grab = { position: { x: 20, y: 500 }, hold: { x: 5, y: 5 } };
  const small = {
    viewport: { width: 1000, height: 300 },
    size: { width: 100, height: 100 },
    offset: 0,
    constrained: true,
  };

  expect(draggedTo(grab, { x: 35, y: 505 }, "x", small)).toEqual({ x: 30, y: 200 });
});
