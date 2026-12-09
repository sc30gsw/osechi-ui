import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { paletteClass, paletteToken, shades } from "#/src/color-table.ts";
import { builtStylesheet } from "#/tests/built-library.ts";
import { tokenValues } from "../../../scripts/tokens";

function shadesOf(palette: string): string[] {
  const values: string[] = [];
  postcss.parse(builtStylesheet).walkRules(`.${paletteClass(palette)}`, (rule) => {
    rule.walkDecls((declaration) => {
      values.push(`${declaration.prop}:${declaration.value}`);
    });
  });
  return values;
}

test("orange is a palette of its own: its class sets its shades from its own tokens, and the colour tokens hold one for each shade", () => {
  expect(shadesOf("orange")).not.toEqual(shadesOf("yellow"));
  expect(shadesOf("orange").join(";")).toContain(`var(${paletteToken("orange", "6")})`);
  expect(
    Object.keys(tokenValues()).filter((name) => name.startsWith("--osechi-color-orange-")),
  ).toEqual(shades.map((shade) => paletteToken("orange", shade)));
});
