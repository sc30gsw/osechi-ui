import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { SemiCircleProgress } from "#/dist/index.js";
import { rootElementOf, valuesOf } from "#/tests/markup.ts";

test("a full bar keeps the aria-labelledby the app gives and carries no state of the behaviour layer", () => {
  const root = rootElementOf(
    renderToString(() => <SemiCircleProgress value={100} aria-labelledby="heading" />),
  );
  expect(valuesOf(root, "aria-labelledby")).toEqual(["heading"]);
  expect(valuesOf(root, "data-complete")).toEqual([]);
});
