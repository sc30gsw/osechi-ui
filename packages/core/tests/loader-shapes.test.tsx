import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Loader } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

const color = "var(--loader-color, currentColor)";

function paintOf(type: "oval" | "bars", keepsTheClass: boolean) {
  const Shape = Loader.defaultLoaders[type];
  const html = renderToString(() => (
    <Loader
      type="mine"
      loaders={{ mine: (props) => <Shape class={keepsTheClass ? props.class : undefined} /> }}
    />
  ));
  const drawing = elementsOf(html).find(({ tag }) => tag === "svg");
  return Object.fromEntries(
    (drawing?.attributes ?? []).filter(([name]) => ["fill", "stroke", "width"].includes(name)),
  );
}

test("a drawing in the root of Loader takes the size and the colour of the root", () => {
  expect(paintOf("oval", true)).toEqual({ fill: "none", width: "100%" });
  expect(paintOf("bars", true)).toEqual({ width: "100%" });
});

test("a drawing in a root without Loader's class takes the size and the colour of Loader itself", () => {
  expect(paintOf("oval", false)).toEqual({ fill: "none", stroke: color, width: "1em" });
  expect(paintOf("bars", false)).toEqual({ fill: color, width: "1em" });
});
