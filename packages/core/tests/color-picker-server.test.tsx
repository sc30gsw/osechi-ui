import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { ColorPicker } from "#/dist/index.js";
import { partElementOf, valuesOf } from "#/tests/markup.ts";

test("the server writes the place of the thumb, the colour as text and the value of the form", () => {
  const markup = renderToString(() => (
    <ColorPicker saturationLabel="Shade" hueLabel="Hue" name="ink" value="#336699" />
  ));
  const area = partElementOf(markup, "osechi-ColorPicker-saturation");
  expect(["role", "aria-valuetext"].flatMap((name) => valuesOf(area, name))).toEqual([
    "slider",
    "rgba(51, 102, 153, 1)",
  ]);
  const thumb = partElementOf(markup, "osechi-ColorPicker-thumb");
  const style = String(valuesOf(thumb, "style")[0]);
  expect(style).toContain("--color-slider-at:66.667%");
  expect(style).toContain("--color-slider-down:40%");
  expect(markup).toMatch(/<input[^>]*name="ink"[^>]*value="#336699"/);
});

test("the server writes no style from a swatch whose text would end its declaration", () => {
  const markup = renderToString(() => <ColorPicker swatches={["red;position:fixed;inset:0"]} />);
  const style = String(valuesOf(partElementOf(markup, "osechi-ColorPicker-swatch"), "style")[0]);
  expect(style).toContain("--color-picker-tick");
  expect(style).not.toContain("position:fixed");
});
