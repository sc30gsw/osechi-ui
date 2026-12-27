import { readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";

const packages = join(import.meta.dirname, "../..");
const stylesheets = ["core", "carousel", "dates", "dropzone"];
const pixels = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)px\b/g;
const roundEnds = 999;
const ofAHiddenElement = ["width:1px", "height:1px", "margin:-1px"];
const deviceSteps = ["--carousel-size-step"];

function unscaledIn(css: string): string[] {
  const found: string[] = [];
  postcss.parse(css).walkDecls((declaration) => {
    const written = `${declaration.prop}:${declaration.value}`;
    if (ofAHiddenElement.includes(written) || deviceSteps.includes(declaration.prop)) return;
    const lengths = (declaration.value.match(pixels) ?? []).map(Number.parseFloat);
    if (lengths.some((length) => length !== 0 && length < roundEnds)) {
      found.push(written);
    }
  });
  return found;
}

test("a length in px is found, but for none, a round end and the box of a hidden element", () => {
  expect(
    unscaledIn(
      "a{border-width:1px;margin:0px;border-radius:9999px}b{width:1px;height:1px;margin:-1px}i{inset:calc(100% - .5px)}",
    ),
  ).toEqual(["border-width:1px", "inset:calc(100% - .5px)"]);
});

test.each(stylesheets)(
  "each length of the %s stylesheet is in rem, so that it follows the theme's scale",
  (name) => {
    expect(unscaledIn(readFileSync(join(packages, name, "dist/styles.css"), "utf8"))).toEqual([]);
  },
);
