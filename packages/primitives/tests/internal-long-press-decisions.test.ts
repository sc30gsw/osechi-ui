import { expect, test } from "vite-plus/test";
import {
  type LongPress,
  longPressAfter,
  movedTooFar,
} from "#/src/internal-long-press-decisions.ts";

const both = ["mouse", "touch"] as const;

test("longPressAfter calls nothing for a threshold that passes with no press to hold", () => {
  const idle: LongPress = { phase: "idle" };
  const long: LongPress = { phase: "long", input: "mouse" };

  expect(longPressAfter(idle, { type: "held" }, both)).toEqual({ press: idle, call: "none" });
  expect(longPressAfter(long, { type: "held" }, both)).toEqual({ press: long, call: "none" });
});

test("longPressAfter lets the input that started a press end it when events no longer names it", () => {
  const press: LongPress = { phase: "pressed", input: "mouse" };

  expect(longPressAfter(press, { type: "end", input: "mouse" }, [])).toEqual({
    press: { phase: "idle" },
    call: "onCancel",
  });
  expect(longPressAfter(press, { type: "end", input: "touch" }, [])).toEqual({
    press,
    call: "none",
  });
});

test("movedTooFar measures the straight line, and is never true with cancelOnMove off", () => {
  const from = { x: 1, y: 1 };

  expect(movedTooFar(from, { x: 7, y: 9 }, true)).toBe(false);
  expect(movedTooFar(from, { x: 7, y: 10 }, true)).toBe(true);
  expect(movedTooFar(from, { x: 4, y: 5 }, 4)).toBe(true);
  expect(movedTooFar(from, from, 0)).toBe(false);
  expect(movedTooFar(from, { x: 900, y: 900 }, false)).toBe(false);
});
