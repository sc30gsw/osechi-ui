import { expect, test } from "vite-plus/test";
import { mouse, touch } from "#/spec/gestures.ts";
import { pointOf } from "#/src/internal-point.ts";
import "#/tests/support/browser-harness.ts";
import { box } from "#/tests/support/dom.ts";

test("pointOf gives where a mouse is, the first finger, the finger that lifted last, or nothing", () => {
  const element = box("pressed");
  const finger = (now: [number, number][], changed: [number, number][]) =>
    pointOf(touch(element, "touchend", now, changed) as TouchEvent);

  expect(pointOf(mouse(element, "mousedown", [3, 4]))).toEqual({ x: 3, y: 4 });
  expect(
    finger(
      [
        [5, 6],
        [7, 8],
      ],
      [[7, 8]],
    ),
  ).toEqual({ x: 5, y: 6 });
  expect(finger([], [[7, 8]])).toEqual({ x: 7, y: 8 });
  expect(finger([], [])).toBeUndefined();
});
