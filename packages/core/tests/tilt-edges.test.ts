import { expect, test } from "vite-plus/test";
import { edgeRatio } from "#/src/tilt-edges.ts";

test.each([
  [0, 0],
  [-0, 0],
  [0.25, 0.5],
  [0.5, 1],
  [-0.5, -1],
  [3, 1],
  [-3, -1],
])("%d from the centre is %d of the way to the edge", (fromCentre, ratio) => {
  expect(edgeRatio(fromCentre)).toBe(ratio);
});
