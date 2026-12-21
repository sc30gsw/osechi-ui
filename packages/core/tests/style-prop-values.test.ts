import { expect, test } from "vite-plus/test";
import type { BoxProps } from "#/src/index.ts";
import { render } from "#/tests/fixture-markup.ts";
import { declarationsIn, rootElementOf, valuesOf } from "#/tests/markup.ts";

function written(props: BoxProps): Record<string, string> {
  const root = rootElementOf(render("Box", props));
  return Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]));
}

test.each([
  ["text", "--osechi-font-family"],
  ["mono", "--osechi-font-family-monospace"],
  ["monospace", "--osechi-font-family-monospace"],
  ["heading", "--osechi-font-family-headings"],
  ["headings", "--osechi-font-family-headings"],
])("ff=%s reads the theme's font family token %s", (ff, token) => {
  expect(written({ ff })).toEqual({ "--sx-ff": `var(${token})` });
});

test("ff given a family that is no keyword writes the family as given", () => {
  expect(written({ ff: "Georgia, serif" })).toEqual({ "--sx-ff": "Georgia, serif" });
});
