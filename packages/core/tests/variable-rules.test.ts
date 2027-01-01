import { expect, test } from "vite-plus/test";
import { childRuleLayer } from "#/src/layers.ts";
import {
  breakpointRules,
  breakpointWidths,
  classesOfVariable,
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
