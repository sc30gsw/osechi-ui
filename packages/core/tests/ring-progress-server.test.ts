import { expect, test } from "vite-plus/test";
import { readsInOneRender } from "#/tests/fixture-markup.ts";

test("the sections are read once in a render, so a tooltip written in them is created once", () => {
  expect(readsInOneRender("RingProgress", "sections")).toBe(1);
});
