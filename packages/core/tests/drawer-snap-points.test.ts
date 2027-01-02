import { expect, test } from "vite-plus/test";
import { cssRestOf, largestOf, restOf } from "#/src/drawer-snap-points.ts";

test("a snap point that is not a number rests with the whole Drawer open", () => {
  expect(restOf(Number.NaN, 400)).toBe(0);
  expect(cssRestOf(Number.NaN, "100vh")).toBe("calc(0 * 100vh)");
});

test("a number over 1 and a length are pixels, and a number up to 1 and a percentage are parts of the Drawer", () => {
  const points = [100, "100px", "-5px", 1, 0.25, "25%", "200%"] as const;
  expect(points.map((point) => restOf(point, 400))).toEqual([300, 300, 400, 0, 300, 300, 0]);
  expect(cssRestOf("100px", "100vh")).toBe("max(0px, 100vh - 100px)");
});

test("the largest snap point depends on the size, and the last of equal ones is taken", () => {
  expect(largestOf(["300px", 0.5], 400)).toBe("300px");
  expect(largestOf(["300px", 0.5], 800)).toBe(0.5);
  expect(largestOf([1, "100%"], 400)).toBe("100%");
  expect(largestOf([], 400)).toBeUndefined();
});
