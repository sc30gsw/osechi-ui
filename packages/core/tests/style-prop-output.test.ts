import { readdirSync } from "node:fs";
import { join } from "node:path";
import type postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { STYLE_PROP_LAYER, VARIABLES_MODULE } from "#/build-pipeline.mjs";
import {
  canonicalStylePropNames,
  cssWideKeywords,
  keywordClass,
  takesAClass,
  responsiveKeys,
  stylePropClass,
  stylePropNames,
  stylePropTable,
  variableClass,
  visibilityClasses,
} from "#/src/style-prop-table.ts";
import { childRuleLayer } from "#/src/layers.ts";
import { coreVariableRows, dist, variableNames, variableRows } from "#/tests/built-library.ts";
import { inStylePropLayer, nestedLayerOrder } from "#/tests/cascade-layers.ts";

import {
  ownerBreakpoints,
  stylePropSelectorPrefix,
  stylePropCustomProperty,
  builtStylePropTable,
  builtLayers,
  builtVariablesModule,
  libraryLayer,
  registrations,
  descriptor,
  setsEverythingAndMore,
  stylePropLayerRules,
  runTimeImportsOf,
  parseSelector,
} from "#/tests/built-stylesheet.ts";

test("the style-prop layer holds the style-prop classes and the registrations of their custom properties, each with the library prefix, and nothing else", () => {
  const { inside, outside } = stylePropLayerRules();
  const atRulesInside: string[] = [];
  libraryLayer().walkAtRules((rule) => {
    if (inStylePropLayer(rule)) atRulesInside.push(`@${rule.name} ${rule.params}`);
  });

  expect(inside.length).toBeGreaterThan(0);
  expect(
    inside.filter(
      ({ selector }) =>
        !/^\.[\w-]+$/.test(selector) || !selector.startsWith(stylePropSelectorPrefix),
    ),
  ).toEqual([]);
  expect(
    outside.filter(
      ({ selector, inColorSchemeLayer }) =>
        selector.includes(stylePropSelectorPrefix) && !inColorSchemeLayer,
    ),
  ).toEqual([]);
  expect(
    atRulesInside.filter(
      (rule) =>
        !rule.startsWith("@media ") &&
        !rule.startsWith(`@property ${stylePropCustomProperty}`) &&
        rule !== `@layer ${childRuleLayer}`,
    ),
  ).toEqual([]);
});

test("every custom property a style-prop rule reads is registered once in the style-prop layer, with any syntax and not inherited", () => {
  const read = stylePropLayerRules().inside.flatMap(({ declarations }) =>
    declarations.flatMap((declaration) => /var\((--[\w-]+)\)/.exec(declaration)?.[1] ?? []),
  );
  const registered = registrations();
  const violations = [
    ...read.flatMap((property) => {
      const found = registered.filter(({ params }) => params === property);
      if (found.length !== 1) return [`${property}: register it once, not ${found.length} times.`];
      const [rule] = found;
      return [
        ...(descriptor(rule, "syntax") === '"*"' ? [] : [`${property}: give it syntax "*".`]),
        ...(descriptor(rule, "inherits") === "false"
          ? []
          : [
              `${property}: register it with inherits: false, so an ancestor's value never reaches it.`,
            ]),
        ...(inStylePropLayer(rule)
          ? []
          : [`${property}: register it inside @layer ${STYLE_PROP_LAYER}.`]),
      ];
    }),
    ...registered
      .filter(({ params }) => !read.includes(params))
      .map(({ params }) => `${params}: no style-prop rule reads it; remove its registration.`),
  ];

  expect(read.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

function placesOf(name: string, responsive: boolean) {
  return [
    { suffix: name, media: undefined },
    ...(responsive ? ownerBreakpoints : []).map(([breakpoint, width]) => ({
      suffix: `${name}-${breakpoint}`,
      media: `(min-width: ${width})`,
    })),
  ];
}

const stylePropSelectors = new Set(
  canonicalStylePropNames.flatMap((name) =>
    placesOf(name, true).flatMap(({ suffix }) => [
      `${stylePropSelectorPrefix}${suffix}`,
      ...cssWideKeywords.map((keyword) => `${stylePropSelectorPrefix}${suffix}-${keyword}`),
    ]),
  ),
);

test(
  "each style prop, and each variable whose row names the property it feeds, has at its base and at each breakpoint it takes one class for each CSS-wide keyword but initial on a property that is not inherited, which its custom property expresses, and that class sets that property to the keyword in the media query of the class that reads its custom property",
  { tags: ["rule:component-takes-style-prop"] },
  () => {
    const { inside } = stylePropLayerRules();
    const owners = [
      ...canonicalStylePropNames.map((name) => ({
        name,
        property: stylePropTable[name].property,
        responsive: true,
      })),
      ...coreVariableRows.flatMap(({ name, row }) =>
        row.property === undefined
          ? []
          : [{ name, property: row.property, responsive: row.responsive }],
      ),
    ];
    const shown = ({ selector, media, declarations }: (typeof inside)[number]) =>
      `${selector} in ${media ?? "no media query"} declares ${declarations.join("; ")}`;
    const violations = owners.flatMap(({ name, property, responsive }) =>
      placesOf(name, responsive).flatMap(({ suffix, media }) =>
        cssWideKeywords.flatMap((keyword) => {
          const selector = `${stylePropSelectorPrefix}${suffix}-${keyword}`;
          const wanted = `${selector} in ${media ?? "no media query"} declares ${property}:${keyword}`;
          const written = inside.filter((rule) => rule.selector === selector).map(shown);
          const expected = takesAClass(property, keyword) ? [wanted] : [];
          return JSON.stringify(written) === JSON.stringify(expected)
            ? []
            : [
                `packages/core/src/style-prop-table.ts: emit ${expected.join("") || `no ${selector}`} once, not ${written.join(", ") || "nothing"}.`,
              ];
        }),
      ),
    );

    expect(owners.length).toBeGreaterThan(canonicalStylePropNames.length);
    expect(violations).toEqual([]);
  },
);

test(
  "every rule of a variable comes before every style-prop rule, so a style prop beats a keyword that a component's variable sets on the same property",
  { tags: ["rule:component-takes-style-prop"] },
  () => {
    const { inside } = stylePropLayerRules();
    const variableSelectors = coreVariableRows.flatMap(({ name }) =>
      responsiveKeys.map((key) => `.${variableClass(name, key)}`),
    );
    const ofAVariable = (selector: string) =>
      variableSelectors.some(
        (variable) => selector === variable || selector.startsWith(`${variable}-`),
      );
    const lastVariable = inside.findLastIndex(({ selector }) => ofAVariable(selector));
    const firstStyleProp = inside.findIndex(({ selector }) => stylePropSelectors.has(selector));

    expect(lastVariable).toBeGreaterThan(0);
    expect(lastVariable).toBeLessThan(firstStyleProp);
  },
);

test("an alias writes no rule of its own, so the prop it aliases carries its CSS", () => {
  const aliases = stylePropNames.filter(
    (name) => !canonicalStylePropNames.some((own) => own === name),
  );
  const selectors = stylePropLayerRules().inside.map(({ selector }) => selector);
  const properties = registrations().map(({ params }) => params);

  expect(aliases.length).toBeGreaterThan(0);
  expect(
    aliases.filter((alias) =>
      [...selectors, ...properties].some(
        (written) =>
          written === `${stylePropSelectorPrefix}${alias}` ||
          written.startsWith(`${stylePropSelectorPrefix}${alias}-`) ||
          written === `${stylePropCustomProperty}${alias}` ||
          written.startsWith(`${stylePropCustomProperty}${alias}-`),
      ),
    ),
  ).toEqual([]);
});

test("every rule of a shorthand style prop, at every breakpoint and for every CSS-wide keyword, comes before every rule of a longhand it sets, so the longhand wins", () => {
  const { inside } = stylePropLayerRules();
  const byProperty = new Map<string, number[]>();
  for (const [index, { selector, declarations }] of inside.entries()) {
    const [declaration] = declarations;
    if (!stylePropSelectors.has(selector) || declaration === undefined) continue;
    const property = declaration.slice(0, declaration.indexOf(":"));
    byProperty.set(property, [...(byProperty.get(property) ?? []), index]);
  }
  const properties = [...byProperty.keys()];
  const pairs = properties.flatMap((shorthand) =>
    properties
      .filter((longhand) => setsEverythingAndMore(shorthand, longhand))
      .map((longhand) => ({ shorthand, longhand })),
  );
  const violations = pairs.flatMap(({ shorthand, longhand }) => {
    const lastShorthand = Math.max(...(byProperty.get(shorthand) ?? []));
    const firstLonghand = Math.min(...(byProperty.get(longhand) ?? []));
    return lastShorthand < firstLonghand
      ? []
      : [
          `packages/core/src/style-prop-table.ts: a ${shorthand} rule comes after a ${longhand} rule, so the shorthand undoes the longhand at that breakpoint. Emit every ${shorthand} rule first.`,
        ];
  });

  expect(pairs.map(({ shorthand, longhand }) => `${shorthand} > ${longhand}`)).toEqual(
    expect.arrayContaining([
      "margin > margin-inline",
      "padding-block > padding-top",
      "inset > top",
      "background > background-size",
    ]),
  );
  expect(violations).toEqual([]);
});

test(
  "the built style-prop table imports only the layer registry, which imports nothing, and each built Component.variables.js imports only defineVariables, and joinedNeighbours where it joins its children, from the variables module, which imports nothing, so build.mjs can load them in plain Node",
  { tags: ["rule:component-variables-sit-beside"] },
  () => {
    const variablesModules = readdirSync(dist).filter((entry) => VARIABLES_MODULE.test(entry));

    expect(
      runTimeImportsOf(join(dist, builtStylePropTable)),
      "packages/core/src/style-prop-table.ts: import only the layer registry at run time. build.mjs loads this module in plain Node, before the rest of the library is bundled.",
    ).toEqual([`import { childRuleLayer } from "./${builtLayers}";`]);
    for (const plain of [builtLayers, builtVariablesModule]) {
      expect(
        runTimeImportsOf(join(dist, plain)),
        `packages/core/src/${plain.replace(/\.js$/, ".ts")}: remove each import that stays at run time. build.mjs loads this module in plain Node, before the rest of the library is bundled.`,
      ).toEqual([]);
    }
    expect(variablesModules.length).toBeGreaterThan(0);
    for (const entry of variablesModules) {
      expect(
        runTimeImportsOf(join(dist, entry)),
        `packages/core/src/${entry.replace(/\.js$/, ".ts")}: import only defineVariables and joinedNeighbours, from the variables module, at run time. build.mjs loads this module in plain Node, before the rest of the library is bundled.`,
      ).toEqual([
        expect.toBeOneOf([
          `import { defineVariables } from "./${builtVariablesModule}";`,
          `import { defineVariables, joinedNeighbours } from "./${builtVariablesModule}";`,
        ]),
      ]);
    }
  },
);

test("each style prop reads its own custom property, at its base and then at each breakpoint in ascending order", () => {
  const { inside } = stylePropLayerRules();
  const violations = canonicalStylePropNames.flatMap((name) => {
    const expected = [
      { suffix: name, media: undefined },
      ...ownerBreakpoints.map(([breakpoint, width]) => ({
        suffix: `${name}-${breakpoint}`,
        media: `(min-width: ${width})`,
      })),
    ];
    const found = inside.filter(({ selector }) =>
      expected.some(({ suffix }) => selector === `${stylePropSelectorPrefix}${suffix}`),
    );
    const wanted = expected.map(
      ({ suffix, media }) => `${stylePropSelectorPrefix}${suffix} in ${media ?? "no media query"}`,
    );
    const written = found.map(
      ({ selector, media }) => `${selector} in ${media ?? "no media query"}`,
    );
    const reads = found.filter(
      ({ selector, declarations }) =>
        declarations.length !== 1 || !declarations[0].endsWith(`:var(--${selector.slice(1)})`),
    );
    return [
      ...(JSON.stringify(written) === JSON.stringify(wanted)
        ? []
        : [
            `packages/core/src/style-prop-table.ts: emit ${wanted.join(", ")} in that order for ${name}, not ${written.join(", ")}.`,
          ]),
      ...reads.map(
        ({ selector, declarations }) =>
          `packages/core/src/style-prop-table.ts: ${selector} declares ${declarations.join("; ")}; make it set one property to var(--${selector.slice(1)}).`,
      ),
    ];
  });

  expect(violations).toEqual([]);
});

test(
  "hiddenFrom and visibleFrom hide the element from, or below, each breakpoint, after every style-prop rule",
  { tags: ["rule:component-takes-style-prop"] },
  () => {
    const { inside } = stylePropLayerRules();
    const stylePropSelectors = canonicalStylePropNames.flatMap((name) => [
      `${stylePropSelectorPrefix}${name}`,
      ...ownerBreakpoints.map(([breakpoint]) => `${stylePropSelectorPrefix}${name}-${breakpoint}`),
    ]);
    const lastStyleProp = inside.findLastIndex(({ selector }) =>
      stylePropSelectors.includes(selector),
    );
    const expected = ownerBreakpoints.flatMap(([breakpoint, width]) => [
      {
        selector: `${stylePropSelectorPrefix}hidden-from-${breakpoint}`,
        media: `(min-width: ${width})`,
      },
      {
        selector: `${stylePropSelectorPrefix}visible-from-${breakpoint}`,
        media: `(width < ${width})`,
      },
    ]);
    const hiding = ["--sx-hidden:none", "display:var(--sx-hidden)"];
    const violations = expected.flatMap(({ selector, media }) => {
      const index = inside.findIndex((rule) => rule.selector === selector);
      const rule = inside[index];
      if (!rule) return [`packages/core/src/style-prop-table.ts: emit ${selector}.`];
      return [
        ...(rule.media === media
          ? []
          : [`${selector}: put it in @media ${media}, not ${rule.media}.`]),
        ...(JSON.stringify(rule.declarations) === JSON.stringify(hiding)
          ? []
          : [
              `${selector}: declare ${hiding.join("; ")} and nothing else, not ${rule.declarations.join("; ")}.`,
            ]),
        ...(index > lastStyleProp
          ? []
          : [
              `${selector}: emit it after every style-prop rule, so the display prop cannot undo it.`,
            ]),
      ];
    });

    expect(violations).toEqual([]);
  },
);

test("two components that name a variable alike give it the same row, and no variable shares a class with a style prop, so one class and one custom property serve each name", () => {
  const valueClasses = canonicalStylePropNames.flatMap((name) =>
    responsiveKeys.map((key) => stylePropClass(name, key)),
  );
  const stylePropClasses = [
    ...valueClasses,
    ...valueClasses.flatMap((each) =>
      cssWideKeywords.map((keyword) => keywordClass(each, keyword)),
    ),
    ...visibilityClasses,
  ];
  const variableClasses = variableNames.flatMap((name) =>
    responsiveKeys.map((key) => variableClass(name, key)),
  );

  expect(variableNames.length).toBeGreaterThan(0);
  for (const { of, name, row } of variableRows) {
    const first = variableRows.find((other) => other.name === name);
    expect(row, `${name} of ${of.component} and of ${first?.of.component}`).toEqual(first?.row);
  }
  expect(variableClasses.filter((found) => stylePropClasses.includes(found))).toEqual([]);
});

test(
  "every rule of a variable that another row's shorthand sets too, at every breakpoint and for every CSS-wide keyword, comes after every rule of that row, so the longhand wins",
  { tags: ["rule:variable-component-variables"] },
  () => {
    const { inside } = stylePropLayerRules();
    const placesOf = (name: string) => {
      const selectors = new Set(
        responsiveKeys.flatMap((key) => {
          const className = variableClass(name, key);
          return [
            `.${className}`,
            ...cssWideKeywords.map((keyword) => `.${keywordClass(className, keyword)}`),
          ];
        }),
      );
      return inside.flatMap(({ selector }, index) => (selectors.has(selector) ? [index] : []));
    };
    const longhands = coreVariableRows.flatMap(({ name, row }) =>
      row.within === undefined ? [] : [{ name, shorthand: row.within }],
    );

    expect(longhands).toEqual(
      expect.arrayContaining([
        { name: "flex-row-gap", shorthand: "flex-gap" },
        { name: "flex-column-gap", shorthand: "flex-gap" },
      ]),
    );
    for (const { name, shorthand } of longhands) {
      const before = placesOf(shorthand);
      expect(before.length, `${shorthand}, which ${name} is within, has rules`).toBeGreaterThan(0);
      expect(
        Math.max(...before),
        `every ${shorthand} rule comes before every ${name} rule`,
      ).toBeLessThan(Math.min(...placesOf(name)));
    }
  },
);

test("each variable sets, from its own --sx- custom property, the property its row names, or else the custom property named for it, at its base and, when it is responsive, then at each breakpoint in ascending order", () => {
  const { inside } = stylePropLayerRules();
  const violations = coreVariableRows.flatMap(({ name, row }) => {
    const property = row.property ?? `--${name}`;
    const keys = row.responsive ? ownerBreakpoints : [];
    const expected = [
      { selector: `.${variableClass(name, "base")}`, media: undefined },
      ...keys.map(([breakpoint, width]) => ({
        selector: `${stylePropSelectorPrefix}${name}-${breakpoint}`,
        media: `(min-width: ${width})`,
      })),
    ];
    const found = inside.filter(({ selector }) =>
      responsiveKeys.some((key) => selector === `.${variableClass(name, key)}`),
    );
    const written = found.map(
      ({ selector, media }) => `${selector} in ${media ?? "no media query"}`,
    );
    const wanted = expected.map(
      ({ selector, media }) => `${selector} in ${media ?? "no media query"}`,
    );
    const reads = found.filter(
      ({ selector, declarations }) =>
        JSON.stringify(declarations) !==
        JSON.stringify([`${property}:var(--${selector.slice(1)})`]),
    );
    return [
      ...(JSON.stringify(written) === JSON.stringify(wanted)
        ? []
        : [
            `packages/core/src/style-prop-table.ts: emit ${wanted.join(", ")} for ${name}, not ${written.join(", ")}.`,
          ]),
      ...reads.map(
        ({ selector, declarations }) =>
          `${selector} declares ${declarations.join("; ")}; make it set ${property} to var(--${selector.slice(1)}).`,
      ),
    ];
  });

  expect(violations).toEqual([]);
});

test(
  "each child rule is one selector, from an element that carries a variable's class to its children, or to the children of a child one attribute selector names, joined by > alone, in a layer nested first in the style-prop layer, so a style prop on a child beats it",
  { tags: ["rule:variable-component-variables"] },
  () => {
    let styleProps: postcss.AtRule | undefined;
    libraryLayer().walkAtRules("layer", (rule) => {
      if (rule.params === STYLE_PROP_LAYER) styleProps = rule;
    });
    const { childRules } = stylePropLayerRules();
    const variableClasses = coreVariableRows.map(({ name }) => variableClass(name, "base"));
    const problems = childRules.flatMap(({ selector }) => {
      const { compounds, combinators, list } = parseSelector(selector);
      const [owner = "", child, grandchild] = compounds;
      const carrier = /^\.([\w-]+)/.exec(owner)?.[1];
      return [
        ...(list ? [`${selector}: write one selector, not a list.`] : []),
        ...(combinators.every((combinator) => combinator === ">")
          ? []
          : [`${selector}: join its compound selectors with > alone.`]),
        ...(carrier !== undefined && variableClasses.includes(carrier)
          ? []
          : [`${selector}: start from the class of a variable.`]),
        ...(child === undefined ||
        compounds.length > 3 ||
        (grandchild !== undefined && !/^\[[^\]]+\]$/.test(child))
          ? [
              `${selector}: style the children, or the children of a child one attribute selector names, and no deeper.`,
            ]
          : []),
      ];
    });

    expect(styleProps && nestedLayerOrder(styleProps)).toEqual([childRuleLayer]);
    expect(childRules.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  },
);

test("the child rule check reads a selector's combinators outside quotes, brackets and parentheses, a run of spaces around one as that one, and a comma outside them as a list", () => {
  expect(parseSelector(".a  >  .b .c+.d~.e")).toEqual({
    compounds: [".a", ".b", ".c", ".d", ".e"],
    combinators: [">", " ", "+", "~"],
    list: false,
  });
  expect(parseSelector(`.a[data-x="b ] c, d"] > :is(.e .f, .g)[title='x ] y'] .h`)).toEqual({
    compounds: ['.a[data-x="b ] c, d"]', ":is(.e .f, .g)[title='x ] y']", ".h"],
    combinators: [">", " "],
    list: false,
  });
  expect(parseSelector(".a > .b, .c").list).toBe(true);
});

test(
  "the custom property named for a variable whose row names no property is read by a component's compiled styles or a child rule, and the one named for a variable whose row names the property it feeds is read by none, since the variable's class sets that property itself",
  { tags: ["rule:variable-component-variables"] },
  () => {
    const { outside, childRules } = stylePropLayerRules();
    const readers = [...outside, ...childRules].flatMap(({ declarations }) => declarations);
    const violations = coreVariableRows.flatMap(({ name, row }) => {
      const reads = readers.filter((declaration) =>
        new RegExp(`var\\(--${name}\\s*[,)]`).test(declaration),
      );
      if (row.property === undefined) {
        return reads.length > 0
          ? []
          : [`--${name}: read it in the compiled styles or a child rule, or remove its row.`];
      }
      return reads.map(
        (declaration) =>
          `${declaration}: --${name} is never set, because its row names ${row.property}, which its class sets; read ${row.property} from the class instead.`,
      );
    });

    expect(coreVariableRows.some(({ row }) => row.property !== undefined)).toBe(true);
    expect(violations).toEqual([]);
  },
);
