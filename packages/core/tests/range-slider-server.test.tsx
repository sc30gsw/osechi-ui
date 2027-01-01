import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { RangeSlider } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

test("the server writes each value on its thumb and its hidden input, and the bar between them", () => {
  const markup = renderToString(() => (
    <RangeSlider thumbLabel="Price" name="price" max={50} defaultValue={[10, 30]} />
  ));
  const elements = elementsOf(markup);
  expect(elements.flatMap((element) => valuesOf(element, "aria-valuenow"))).toEqual(["10", "30"]);
  const inputs = elements.filter(({ tag }) => tag === "input");
  expect(inputs.map((input) => [...valuesOf(input, "name"), ...valuesOf(input, "value")])).toEqual([
    ["price_from", "10"],
    ["price_to", "30"],
  ]);
  expect(markup).toContain("--slider-bar-offset:calc(20% - ");
  expect(markup).toContain("--slider-bar-width:calc(40% + ");
});
