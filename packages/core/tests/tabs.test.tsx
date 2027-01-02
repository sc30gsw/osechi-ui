import { createComponent, renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { builtComponents, library } from "#/tests/built-library.ts";
import { elementsOf, valuesOf } from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const generatedRuns = 200;
const value = fc.stringMatching(/^[a-z]{1,6}$/);

test(
  "on the server, a tab carries data-active exactly when its aria-selected is true, for generated tabs and a generated value, controlled or not",
  { tags: ["rule:tab-carries-data-active-tabs"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.uniqueArray(fc.record({ value, disabled: fc.boolean() }), {
          minLength: 1,
          maxLength: 5,
          selector: (tab) => tab.value,
        }),
        fc.option(fc.nat(), { nil: undefined }),
        fc.boolean(),
        (tabs, position, controlled) => {
          const selected = position === undefined ? null : tabs[position % tabs.length].value;
          const html = renderToString(() =>
            createComponent(library.Tabs, {
              ...(controlled ? { value: selected } : { defaultValue: selected }),
              get children() {
                return createComponent(library.Tabs.List, {
                  get children() {
                    return tabs.map((tab) =>
                      createComponent(library.Tabs.Tab, { ...tab, children: tab.value }),
                    );
                  },
                });
              },
            }),
          );
          const marked = elementsOf(html)
            .filter(({ tag }) => tag === "button")
            .map((button) => ({
              active: valuesOf(button, "data-active").length === 1,
              selected: valuesOf(button, "aria-selected")[0] === "true",
            }));

          expect(marked).toHaveLength(tabs.length);
          expect(marked.filter(({ selected: isSelected }) => isSelected)).toHaveLength(
            selected === null ? 0 : 1,
          );
          expect(marked.map(({ active }) => active)).toEqual(marked.map(({ selected: s }) => s));
        },
      ),
      { numRuns: generatedRuns },
    );
  },
);

test(
  "on the server, an unselected tab given mod active carries data-active",
  { tags: ["rule:tab-carries-data-active-tabs"] },
  () => {
    const html = renderToString(() =>
      createComponent(library.Tabs, {
        defaultValue: "a",
        get children() {
          return createComponent(library.Tabs.List, {
            get children() {
              return [
                createComponent(library.Tabs.Tab, { value: "a", children: "A" }),
                createComponent(library.Tabs.Tab, { value: "b", mod: "active", children: "B" }),
              ];
            },
          });
        },
      }),
    );
    const unselected = elementsOf(html).find(
      (element) => element.tag === "button" && valuesOf(element, "aria-selected")[0] === "false",
    );

    expect(unselected && valuesOf(unselected, "data-active")).toHaveLength(1);
  },
);

function compiledClassesOn(part: string, unstyled: boolean): string[] {
  const html = renderToString(() =>
    createComponent(library.Tabs, {
      unstyled,
      variant: "pills",
      defaultValue: "a",
      get children() {
        return [
          createComponent(library.Tabs.List, {
            get children() {
              return [
                createComponent(library.Tabs.Tab, { value: "a", children: "A" }),
                createComponent(library.Tabs.Indicator, {}),
              ];
            },
          }),
          createComponent(library.Tabs.Panel, { value: "a", children: "Panel" }),
        ];
      },
    }),
  );
  const classes = elementsOf(html)
    .map((element) =>
      valuesOf(element, "class").flatMap((names) => String(names).split(" ").filter(Boolean)),
    )
    .filter((names) => names.includes(`osechi-${part}-root`));
  expect(classes, `the ${part} with its stable class`).toHaveLength(1);
  return classes.flat().filter((name) => !name.startsWith("osechi-"));
}

test("Tabs with unstyled drops the compiled classes of every member of Tabs", () => {
  const members = builtComponents.filter((name) => /^Tabs./.test(name));
  expect(members).not.toEqual([]);
  for (const part of members) {
    expect(compiledClassesOn(part, false), part).not.toEqual([]);
    expect(compiledClassesOn(part, true), part).toEqual([]);
  }
});

test("on the server, a tab that is a link carries its address and no type", () => {
  const html = renderToString(() =>
    createComponent(library.Tabs, {
      defaultValue: "one",
      get children() {
        return createComponent(library.Tabs.List, {
          get children() {
            return createComponent(library.Tabs.Tab<"a">, {
              value: "one",
              component: "a",
              href: "#one",
              children: "One",
            });
          },
        });
      },
    }),
  );
  const [tab] = elementsOf(html).filter(({ tag }) => tag === "a");
  expect(["role", "href", "type"].map((name) => valuesOf(tab, name))).toEqual([
    ["tab"],
    ["#one"],
    [],
  ]);
});

test("the id false of Tabs names no tab, so that two such Tabs share no id", () => {
  const markup = renderToString(() => (
    <library.Tabs id={false}>
      <library.Tabs.List>
        <library.Tabs.Tab value="one">One</library.Tabs.Tab>
      </library.Tabs.List>
    </library.Tabs>
  ));
  const ids = elementsOf(markup).flatMap((element) => valuesOf(element, "id"));
  expect(ids.filter((id) => String(id).startsWith("false"))).toEqual([]);
});
