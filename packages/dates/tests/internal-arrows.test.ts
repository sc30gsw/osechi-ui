import { expect, test } from "vite-plus/test";
import { directionOf } from "#/src/internal-arrows.ts";

const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "a"];

test("an arrow key names its direction and any other key names none", () => {
  expect(keys.map((key) => directionOf(key, false))).toEqual([
    "up",
    "down",
    "left",
    "right",
    undefined,
    undefined,
  ]);
});

test("left and right change places in a page that reads right to left", () => {
  expect(keys.map((key) => directionOf(key, true))).toEqual([
    "up",
    "down",
    "right",
    "left",
    undefined,
    undefined,
  ]);
});
