import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { SemiCircleProgress } from "#/dist/index.js";
import { elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

test("a full bar keeps the aria-labelledby the app gives and carries no state of the behaviour layer", () => {
  const root = rootElementOf(
    renderToString(() => <SemiCircleProgress value={100} aria-labelledby="heading" />),
  );
  expect(valuesOf(root, "aria-labelledby")).toEqual(["heading"]);
  expect(valuesOf(root, "data-complete")).toEqual([]);
});

test("a bar with no name points at no label, and its circles are drawn as lines with nothing inside", () => {
  const markup = renderToString(() => <SemiCircleProgress value={40} />);
  expect(valuesOf(rootElementOf(markup), "aria-labelledby")).toEqual([]);
  const circles = elementsOf(markup).filter(({ tag }) => tag === "circle");
  expect(circles.map((circle) => valuesOf(circle, "fill"))).toEqual([["none"], ["none"]]);
});
