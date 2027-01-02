import { expect, test } from "vite-plus/test";
import { stylePropClassPrefix } from "#/src/style-prop-table.ts";
import type { VarsResolver } from "#/src/vars-resolver.ts";
import { builtComponents, builtNamed, variableRows } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { browserOnlyComponents } from "#/tests/fixtures.ts";
import { declarationsIn, elementsOf, valuesOf } from "#/tests/markup.ts";

type Resolve = VarsResolver<object, unknown, string>;

const mark = "--given-by-the-test";

const isSetWhileOnThePage = (row: string) =>
  /^(?:tilt-(?:duration|x|y)|app-shell-(?:aside|footer|header|navbar)-.+)$/.test(row);

const resolverOf = (name: string): Resolve | undefined =>
  (builtNamed(name) as { readonly varsResolver?: Resolve }).varsResolver;

const servedWithAResolver = builtComponents.filter(
  (name) => !browserOnlyComponents.includes(name) && resolverOf(name) !== undefined,
);

test.each(
  servedWithAResolver.flatMap((name) =>
    [{}, { size: "xl", radius: "lg", color: "red" }].map((props) => ({ name, props })),
  ),
)(
  "$name.varsResolver gives the variables that the component writes on its parts with $props",
  ({ name, props }) => {
    const resolve = resolverOf(name);
    const resolved: Record<string, object>[] = [];
    const html = render(name, {
      type: undefined,
      ...props,
      vars: (...given: Parameters<Resolve>) => {
        const parts = resolve?.(...given) ?? {};
        resolved.push(parts);
        return Object.fromEntries(Object.keys(parts).map((part) => [part, { [mark]: part }]));
      },
    });
    const written = elementsOf(html).flatMap((element) => {
      const declared = Object.fromEntries(declarationsIn(valuesOf(element, "style")[0]));
      return mark in declared ? [declared] : [];
    });

    expect(written).not.toEqual([]);
    for (const { [mark]: part, ...declared } of written) {
      const expected = new Map(Object.entries(resolved[0]?.[part] ?? {}));
      const own = variableRows.flatMap(({ of, name: row }) => {
        const value = declared[`--${stylePropClassPrefix}-${row}`];
        return of.component === name && value !== undefined && !isSetWhileOnThePage(row)
          ? [[`--${row}`, value] as const]
          : [];
      });
      expect(own.map(([property]) => [property, expected.get(property)])).toEqual(own);
    }
  },
);

const withAResolver = builtComponents.filter((name) => resolverOf(name) !== undefined);

test.each(withAResolver)(
  "%s.varsResolver reads neither the children nor the label it is given",
  (name) => {
    const read: string[] = [];
    const props = {
      get children() {
        read.push("children");
        return "Beans";
      },
      get label() {
        read.push("label");
        return "Beans";
      },
    };

    const parts = resolverOf(name)?.({}, props, {});

    expect(parts).toBeDefined();
    expect(read).toEqual([]);
  },
);

test("a theme with breakpoints of its own keeps the variables of a prop that takes them", () => {
  const resolve = resolverOf("Grid");
  const props = { gap: "md", align: "center" };

  expect(resolve?.({ breakpoints: { sm: "30em" } }, props, undefined)).toEqual(
    resolve?.({}, props, undefined),
  );
  expect(resolve?.({}, props, undefined)["root"]).toHaveProperty("--grid-gap");
});
