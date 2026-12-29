import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Slider } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

test("the server writes the value on the thumb, the bar and the hidden input, and the label that is always on", () => {
  const markup = renderToString(() => (
    <Slider thumbLabel="Volume" name="volume" max={50} defaultValue={20} labelAlwaysOn />
  ));
  const elements = elementsOf(markup);
  const read = (attribute: string, name: string) =>
    elements.flatMap((element) =>
      valuesOf(element, "class").some((value) => String(value).includes(`osechi-Slider-${name}`))
        ? valuesOf(element, attribute)
        : [],
    );
  expect(read("aria-valuenow", "thumb")).toEqual(["20"]);
  expect(String(read("style", "bar")[0])).toContain("--slider-bar-width:calc(40% + ");
  expect(
    elements.filter(({ tag }) => tag === "input").flatMap((input) => valuesOf(input, "value")),
  ).toEqual(["20"]);
  expect(markup).toMatch(/osechi-Slider-label[^>]*>(?:<!--[^>]*-->)*20/);
});
