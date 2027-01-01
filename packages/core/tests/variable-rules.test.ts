import { expect, test } from "vite-plus/test";
import { childRuleLayer } from "#/src/layers.ts";
import {
  breakpointRules,
  breakpointWidths,
  classesOfVariable,
  stylePropRules,
  variableRules,
} from "#/src/style-prop-table.ts";
import { defineVariables } from "#/src/variables.ts";

const registered = (name: string) => `@property --sx-${name}{syntax:"*";inherits:false}`;
const read = (name: string, property: string) => `.sx-${name}{${property}:var(--sx-${name})}`;
const keywords = (name: string, property: string) =>
  ["inherit", "revert", "revert-layer"].map(
    (keyword) => `.sx-${name}-${keyword}{${property}:${keyword}}`,
  );
const childRules = (...rules: readonly string[]) =>
  `@layer ${childRuleLayer}{\n${rules.join("\n")}\n}`;

const plain = { kind: "length", responsive: false } as const;

test("a variable with a property reads its own custom property and takes the keywords of CSS, and one without sets the variable alone", () => {
  const variables = defineVariables("Card", {
    "card-height": { ...plain, property: "height" },
    "card-gap": plain,
  });
  expect(variableRules([variables])).toBe(
    [
      childRules(),
      registered("card-height"),
      registered("card-gap"),
      read("card-height", "height"),
      ...keywords("card-height", "height"),
      read("card-gap", "--card-gap"),
    ].join("\n"),
  );
});

test("a responsive variable has one class for each breakpoint, read in the query of its width, and no other variable has", () => {
  const variables = defineVariables("Card", {
    "card-gap": { ...plain, responsive: true },
    "card-pad": { ...plain, responsive: true },
    "card-size": plain,
  });
  const names = Object.keys(breakpointWidths);
  expect(variableRules([variables])).toBe(
    [
      childRules(),
      ...["card-gap", "card-pad"].flatMap((variable) =>
        [variable, ...names.map((name) => `${variable}-${name}`)].map(registered),
      ),
      registered("card-size"),
      read("card-gap", "--card-gap"),
      read("card-pad", "--card-pad"),
      read("card-size", "--card-size"),
      ...Object.entries(breakpointWidths).map(
        ([name, width]) =>
          `@media (min-width: ${width}){\n${read(`card-gap-${name}`, "--card-gap")}\n${read(`card-pad-${name}`, "--card-pad")}\n}`,
      ),
    ].join("\n"),
  );
});

test("the rules of a theme's breakpoints hold each responsive variable and no other, with nothing between them", () => {
  const variables = defineVariables("Card", {
    "card-gap": { ...plain, responsive: true },
    "card-size": plain,
  });
  const set = { id: "-own", widths: [["wide", "100em"]] } as const;
  const rulesWith = (given: readonly ReturnType<typeof defineVariables>[]) =>
    breakpointRules(given, set);
  const rules = rulesWith([variables]);
  expect(rules).toContain("card-gap");
  expect(rules).not.toContain("card-size");
  expect(rules).not.toMatch(/\}\s*[^\s@.}]/);
});

const hidden = (name: string, query: string) =>
  `@media ${query}{\n.sx-${name}{--sx-hidden:none;display:var(--sx-hidden)}\n}`;

test("a theme's own breakpoints number their classes from the narrowest, for a variable and for what is hidden from or visible from a width", () => {
  const variables = defineVariables("Card", { "card-gap": { ...plain, responsive: true } });
  const rules = breakpointRules([variables], {
    id: "own",
    widths: [
      ["narrow", "10em"],
      ["wide", "100em"],
    ],
  });
  for (const name of ["card-gap-own-0", "card-gap-own-1", "card-gap-own-2"]) {
    expect(rules).toContain(registered(name) + "@property");
    expect(rules).toContain(read(name, "--card-gap"));
  }
  expect(rules).not.toContain("narrow");
  expect(
    rules.endsWith(
      [
        hidden("hidden-from-own-1", "(min-width: 10em)"),
        hidden("hidden-from-own-2", "(min-width: 100em)"),
        hidden("visible-from-own-1", "(width < 10em)"),
        hidden("visible-from-own-2", "(width < 100em)"),
      ].join(""),
    ),
  ).toBe(true);
});

test("the rules of the style props end with those that hide by the width of the page, each on lines of its own", () => {
  const widths = Object.entries(breakpointWidths);
  expect(
    stylePropRules([]).endsWith(
      [
        "",
        registered("hidden"),
        ...widths.map(([name, width]) => hidden(`hidden-from-${name}`, `(min-width: ${width})`)),
        ...widths.map(([name, width]) => hidden(`visible-from-${name}`, `(width < ${width})`)),
      ].join("\n"),
    ),
  ).toBe(true);
});

test("each style prop is read once at a width, and after every rule of a shorthand that holds it", () => {
  const rules = stylePropRules([]);
  for (const [shorthand, longhand] of [
    ["p", "py"],
    ["py", "pt"],
    ["inset", "top"],
  ]) {
    expect(rules.split(`.sx-${longhand}{`)).toHaveLength(2);
    expect(rules.lastIndexOf(`.sx-${shorthand}-xl-`)).toBeGreaterThan(-1);
    expect(rules.indexOf(`.sx-${longhand}{`)).toBeGreaterThan(
      rules.lastIndexOf(`.sx-${shorthand}-xl-`),
    );
  }
});

test("the rules of a longhand come after the ones of every shorthand, so the longhand wins", () => {
  const variables = defineVariables("Card", {
    "card-top": { ...plain, property: "margin-top", within: "card-margin" },
    "card-margin": { ...plain, property: "margin" },
  });
  const rules = variableRules([variables]);
  expect(rules.indexOf(".sx-card-margin-revert-layer{")).toBeGreaterThan(-1);
  expect(rules.indexOf(read("card-top", "margin-top"))).toBeGreaterThan(
    rules.indexOf(".sx-card-margin-revert-layer{"),
  );
});

test("a rule for the children of a part sits in the layer of its own, in its query and after its selector when it has them", () => {
  const variables = defineVariables("Card", {
    "card-gap": {
      ...plain,
      children: [
        { path: ["*", "img"], set: (own) => ({ margin: own, top: "0px" }) },
        {
          media: "print",
          when: "[data-flat]",
          path: ["*"],
          set: (own) => ({ "min-width": own }),
        },
      ],
    },
  });
  expect(variableRules([variables])).toBe(
    [
      childRules(
        ".sx-card-gap>*>img{margin:var(--card-gap);top:0px}",
        "@media print{\n.sx-card-gap[data-flat]>*{min-width:var(--card-gap)}\n}",
      ),
      registered("card-gap"),
      read("card-gap", "--card-gap"),
    ].join("\n"),
  );
});

test("the classes of a variable are one, and one more for each breakpoint when it is responsive", () => {
  expect(classesOfVariable("card-gap", { responsive: false })).toEqual(["sx-card-gap"]);
  expect(classesOfVariable("card-gap", { responsive: true })).toEqual([
    "sx-card-gap",
    ...Object.keys(breakpointWidths).map((name) => `sx-card-gap-${name}`),
  ]);
});
