import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { createFloatingTurns } from "#/src/floating-turns.ts";

const box = { x: 0, y: 0, width: 10, height: 10 };

type Placing = Parameters<ReturnType<typeof createFloatingTurns>["areSpentFor"]>[0];

const placing: Placing = {
  wanted: "bottom",
  flip: undefined,
  side: undefined,
  anchor: box,
  viewport: box,
  size: { width: 10, height: 10 },
};
const larger = { ...placing, size: { width: 20, height: 10 } };

let frames: (() => void)[] = [];

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function drawFrame() {
  const drawn = frames;
  frames = [];
  for (const run of drawn) run();
}

function turned(times: number, first = placing) {
  const turns = createFloatingTurns();
  turns.areSpentFor(first);
  for (let turn = 0; turn < times; turn += 1) turns.add();
  return turns;
}

test("the tenth turn for the same place is the last", () => {
  expect(turned(9).areSpentFor(placing)).toBe(false);
  expect(turned(10).areSpentFor(placing)).toBe(true);
});

test("another anchor starts the turns again, once in a frame", () => {
  const turns = turned(10);
  const moved = { ...placing, anchor: { ...box, x: 1 } };
  expect(turns.areSpentFor(moved), "in the same frame").toBe(true);
  drawFrame();
  expect(turns.areSpentFor(moved), "in the next one").toBe(false);
});

test("another size starts the turns again only after a frame in which nothing was placed", () => {
  const turns = turned(10);
  turns.areSpentFor(placing);
  drawFrame();
  expect(turns.areSpentFor(larger), "placed in the frame before").toBe(true);
  drawFrame();
  drawFrame();
  expect(turns.areSpentFor(larger), "the same size").toBe(true);
  drawFrame();
  drawFrame();
  expect(turns.areSpentFor(placing), "after a frame at rest").toBe(false);
});

test("an app that asks for the side it was given asks for nothing new", () => {
  const turns = turned(10);
  drawFrame();
  expect(turns.areSpentFor({ ...placing, wanted: "top", side: "top" })).toBe(true);
  expect(turns.areSpentFor({ ...placing, wanted: "left", side: "top" })).toBe(false);
});
