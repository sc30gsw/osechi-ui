import { expect, test } from "vite-plus/test";
import { builtComponents, coreVariableRows } from "#/tests/built-library.ts";
import { renderHeadless } from "#/tests/fixture-markup.ts";
import { browserOnlyComponents } from "#/tests/fixtures.ts";
import { classesOf, declarationsIn, elementsOf, valuesOf } from "#/tests/markup.ts";

const served = builtComponents.filter((name) => !browserOnlyComponents.includes(name));
const variables = new Set(coreVariableRows.map(({ name }) => `--${name}`));

test.each(served)(
  "%s under HeadlessOsechiProvider writes no class and no variable of a component",
  (name) => {
    const elements = elementsOf(renderHeadless(name, { size: "xl", radius: "lg", color: "red" }));
    expect(elements.flatMap(classesOf)).toEqual([]);
    expect(elements.flatMap((element) => valuesOf(element, "unstyled"))).toEqual([]);
    expect(
      elements
        .flatMap((element) => declarationsIn(valuesOf(element, "style")[0]))
        .filter(([property]) => variables.has(property) || property.startsWith("--osechi-")),
    ).toEqual([]);
  },
);
