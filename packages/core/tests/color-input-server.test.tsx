import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { ColorInput } from "#/dist/index.js";
import { partElementOf, valuesOf } from "#/tests/markup.ts";

test("the server writes the colour in the field and its preview, and no eye dropper", () => {
  const markup = renderToString(() => <ColorInput label="Ink" name="ink" value="#336699" />);
  const field = partElementOf(markup, "osechi-ColorInput-input");
  expect(["name", "value", "autocomplete"].flatMap((name) => valuesOf(field, name))).toEqual([
    "ink",
    "#336699",
    "off",
  ]);
  expect(markup).toContain("osechi-ColorInput-colorPreview");
  expect(markup).not.toContain("osechi-ColorInput-eyeDropperButton");
});
