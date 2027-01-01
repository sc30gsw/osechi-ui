import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Loader } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

const color = "var(--loader-color, currentColor)";

type Shape = "oval" | "bars";

function paintIn(mine: (given: { class?: JSX.ClassValue }) => JSX.Element) {
  const html = renderToString(() => <Loader type="mine" loaders={{ mine }} />);
  const drawing = elementsOf(html).find(({ tag }) => tag === "svg");
  return Object.fromEntries(
    (drawing?.attributes ?? []).filter(([name]) => ["fill", "stroke", "width"].includes(name)),
  );
}

function paintOf(type: Shape, keepsTheClass: boolean) {
  const Drawn = Loader.defaultLoaders[type];
  return paintIn((given) => <Drawn class={keepsTheClass ? given.class : undefined} />);
}

test("a drawing in the root of Loader takes the size and the colour of the root", () => {
  expect(paintOf("oval", true)).toEqual({ fill: "none", width: "100%" });
  expect(paintOf("bars", true)).toEqual({ width: "100%" });
});

test("a drawing in a root without Loader's class takes the size and the colour of Loader itself", () => {
  expect(paintOf("oval", false)).toEqual({ fill: "none", stroke: color, width: "1em" });
  expect(paintOf("bars", false)).toEqual({ fill: color, width: "1em" });
});

test("an unstyled Loader that is given the class of a styled one draws in its own size and colour", () => {
  const paintOfUnstyled = (type: Shape) =>
    paintIn((given) => <Loader unstyled type={type} class={given.class} />);
  expect(paintOfUnstyled("oval")).toEqual({ fill: "none", stroke: color, width: "1em" });
  expect(paintOfUnstyled("bars")).toEqual({ fill: color, width: "1em" });
});
