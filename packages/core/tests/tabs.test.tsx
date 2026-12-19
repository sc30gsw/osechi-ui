import { createComponent, renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";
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

function compiledClassesOnTabs(unstyled: boolean): string[] {
  const html = renderToString(() =>
    createComponent(library.Tabs, {
      unstyled,
      variant: "pills",
      defaultValue: "a",
      get children() {
        return createComponent(library.Tabs.List, {
          get children() {
            return createComponent(library.Tabs.Tab, { value: "a", children: "A" });
          },
        });
      },
    }),
  );
  return elementsOf(html)
    .filter((element) => element.tag === "button")
    .flatMap((element) => valuesOf(element, "class").flatMap((name) => String(name).split(" ")))
    .filter((name) => !name.startsWith("osechi-"));
}

test("Tabs with unstyled leaves the compiled classes on its tabs", () => {
  const styled = compiledClassesOnTabs(false);

  expect(styled).not.toEqual([]);
  expect(compiledClassesOnTabs(true)).toEqual(styled);
});
