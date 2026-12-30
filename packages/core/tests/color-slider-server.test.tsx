import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { AlphaSlider, HueSlider } from "#/dist/index.js";
import { partElementOf, valuesOf } from "#/tests/markup.ts";

test("the server writes the value, its text and the place of the thumb", () => {
  const markup = renderToString(() => <HueSlider aria-label="Hue" value={90} />);
  const root = partElementOf(markup, "osechi-HueSlider-root");
  expect(
    ["role", "aria-valuenow", "aria-valuetext"].flatMap((name) => valuesOf(root, name)),
  ).toEqual(["slider", "90", "90°"]);
  const style = String(valuesOf(partElementOf(markup, "osechi-HueSlider-thumb"), "style")[0]);
  expect(style).toContain("--color-slider-at:25%");
  expect(style).toContain("--color-slider-thumb:hsl(90, 100%, 50%)");
});

test("the server writes no color that ends its declaration", () => {
  const markup = renderToString(() => (
    <AlphaSlider aria-label="Opacity" value={0.5} color="red; position: fixed" />
  ));
  expect(markup).not.toContain("fixed");
});
