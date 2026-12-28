import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { baseComponents } from "#/component-stylesheets.mjs";
import { builtNamed, builtStylesheet, componentExports, dist } from "#/tests/built-library.ts";
import { enclosingAtRules } from "#/tests/cascade-layers.ts";
import {
  atomicRules,
  conditionsALaterFileOvertakes,
  conditionsOutOfLoadOrder,
  propertiesByClass,
  rulesWithFirst,
} from "#/tests/condition-order.ts";
import { render } from "#/tests/fixture-markup.ts";
import { components, polymorphicComponents } from "#/tests/fixtures.ts";
import { classesOf, elementsOf } from "#/tests/markup.ts";

const folder = join(dist, "styles");
const files = readdirSync(folder).map((file) => file.replace(/\.css$/, ""));
const sheetOf = (name: string) => readFileSync(join(folder, `${name}.css`), "utf8");
const UnstyledButton = builtNamed("UnstyledButton");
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
  const exported = componentExports().filter((name) => name in index);

  expect(exported).toEqual(expect.arrayContaining(["Popover", "Button"]));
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

const exportedAs = new Map(files.map((name) => [index[name], name]));
const members = files.flatMap((name) =>
  Object.values(index[name] ?? {}).flatMap((value) => {
    const member = typeof value === "function" ? exportedAs.get(value) : undefined;
    return member === undefined || member === name ? [] : [{ name, member }];
  }),
);

test("the stylesheet of a component holds every rule of the components it carries, as Popover carries its dropdown", () => {
  expect(members).toContainEqual({ name: "Popover", member: "PopoverDropdown" });
  for (const { name, member } of members) {
    const held = new Set(rulesIn(sheetOf(name)));
    expect(
      rulesIn(sheetOf(member)).filter((rule) => !held.has(rule)),
      `${name}.css, for ${member}`,
    ).toEqual([]);
  }
});

const played = components.filter(([name]) => files.includes(name));

test.each(played)(
  "the base and the stylesheet of %s hold every rule for each class its fixture renders",
  (name, { drawings = [] }) => {
    const classes = new Set(
      [{}, ...drawings].flatMap((drawing) => elementsOf(render(name, drawing)).flatMap(classesOf)),
    );
    const read = (css: string) =>
      rulesIn(css).filter((rule) =>
        [...rule.matchAll(/\.([\w-]+)/g)].some(([, found]) => classes.has(found ?? "")),
      );
    const loaded = new Set([...rulesIn(sheetOf("base")), ...rulesIn(sheetOf(name))]);

    expect(read(builtStylesheet).filter((rule) => !loaded.has(rule))).toEqual([]);
  },
);

const filesAfterTheBase = files.filter((name) => name !== "base");
const everyRule = rulesWithFirst(builtStylesheet, sheetOf("base"));
const everyFileAfterTheBase = "every file after the base";
const classesHeldBy = new Map(
  [
    ...filesAfterTheBase.map((name): [string, string] => [`${name}.css`, sheetOf(name)]),
    [everyFileAfterTheBase, filesAfterTheBase.map(sheetOf).join("\n")] as const,
  ].map(([name, css]) => [name, new Set(atomicRules(css).keys())]),
);

test("the condition of a property that is written last wins, whichever file loads last after the base", () => {
  expect(conditionsOutOfLoadOrder(dist, everyRule, classesHeldBy)).toEqual([]);
});

test.each(baseComponents.map((file) => file.replace(/\.jsx$/, "")))(
  "the base holds every rule of %s, so a component that renders as one wins over it",
  (name) => {
    expect(rulesIn(sheetOf(name))).toEqual(layerStatements(builtStylesheet));
  },
);

const propertyOf = propertiesByClass({ dist, stylesheet: builtStylesheet });

test.each(played)(
  "in %s, also rendered as an UnstyledButton, no file that loads after the base changes which style wins",
  (name, { drawings = [] }) => {
    const asAButton = polymorphicComponents.includes(name) ? [{ component: UnstyledButton }] : [];
    const met = [{}, ...drawings, ...asAButton]
      .flatMap((drawing) => elementsOf(render(name, drawing)))
      .flatMap((element) => [
        ...Map.groupBy(
          classesOf(element).filter((given) => propertyOf.has(given)),
          (given) => propertyOf.get(given),
        ).values(),
      ]);

    expect(
      met.flatMap((classes) => conditionsALaterFileOvertakes(everyRule, classesHeldBy, classes)),
    ).toEqual([]);
  },
);
