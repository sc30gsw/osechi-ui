import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { builtComponents, builtStylesheet, dist, isBuiltComponent } from "#/tests/built-library.ts";
import { enclosingAtRules } from "#/tests/cascade-layers.ts";
import { render } from "#/tests/fixture-markup.ts";
import { classesOf, elementsOf } from "#/tests/markup.ts";

const folder = join(dist, "styles");
const files = readdirSync(folder).map((file) => file.replace(/\.css$/, ""));
const sheetOf = (name: string) => readFileSync(join(folder, `${name}.css`), "utf8");
const index = await import(join(dist, "index.js"));

function rulesIn(css: string): string[] {
  const rules: string[] = [];
  postcss.parse(css).walk((node) => {
    const isAStatement = node.type === "atrule" && node.nodes === undefined;
    const isWhole =
      node.type === "atrule" && (node.name === "property" || node.name === "keyframes");
    const isInAWhole = enclosingAtRules(node).some(({ name }) =>
      ["property", "keyframes"].includes(name),
    );
    if (isInAWhole || !(node.type === "rule" || isAStatement || isWhole)) return;
    const around = enclosingAtRules(node).map(({ name, params }) => `@${name} ${params}`);
    rules.push([...around.toReversed(), node.toString()].join(" "));
  });
  return rules;
}

const layerStatements = (css: string) =>
  rulesIn(css).filter((rule) => /@layer [^{]*,[^{]*$/.test(rule));

test("the build writes a base stylesheet and one for each component the library exports", () => {
  const exported = Object.keys(index).filter((name) => isBuiltComponent(index[name]));

  expect(exported.length).toBeGreaterThan(50);
  expect(files).toEqual(expect.arrayContaining(["base", ...exported]));
});

test("the base and the component stylesheets hold every rule of the whole stylesheet, and no other", () => {
  expect(new Set(files.flatMap((name) => rulesIn(sheetOf(name))))).toEqual(
    new Set(rulesIn(builtStylesheet)),
  );
});

test("each file states the order of the layers as the whole stylesheet does, so any of them can load first", () => {
  const ordered = layerStatements(builtStylesheet);

  expect(ordered).toHaveLength(3);
  for (const name of files) expect(layerStatements(sheetOf(name)), name).toEqual(ordered);
});

test("no component stylesheet repeats a rule of the base", () => {
  const base = new Set(rulesIn(sheetOf("base")));
  const ordered = new Set(layerStatements(builtStylesheet));

  for (const name of files.filter((file) => file !== "base")) {
    const repeated = rulesIn(sheetOf(name)).filter((rule) => base.has(rule) && !ordered.has(rule));
    expect(repeated, name).toEqual([]);
  }
});

test.each(builtComponents.filter((name) => files.includes(name)))(
  "the base and the stylesheet of %s hold every rule for each class it renders",
  (name) => {
    const classes = new Set(elementsOf(render(name, {})).flatMap(classesOf));
    const read = (css: string) =>
      rulesIn(css).filter((rule) =>
        [...rule.matchAll(/\.([\w-]+)/g)].some(([, found]) => classes.has(found ?? "")),
      );
    const loaded = new Set([...rulesIn(sheetOf("base")), ...rulesIn(sheetOf(name))]);

    expect(read(builtStylesheet).filter((rule) => !loaded.has(rule))).toEqual([]);
  },
);
