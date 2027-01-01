import { createComponent, type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library } from "#/tests/built-library.ts";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

type Given = Library.OsechiProviderProps;

function markupUnder(providers: readonly Given[], drawn: () => JSX.Element = () => undefined) {
  const under = ([first, ...rest]: readonly Given[]): JSX.Element =>
    first === undefined
      ? drawn()
      : createComponent(library.OsechiProvider, {
          ...first,
          get children() {
            return under(rest);
          },
        });
  return renderToString(() => under(providers));
}

const stylesIn = (html: string) =>
  elementsOf(html)
    .filter(({ tag }) => tag === "style")
    .flatMap((style) => valuesOf(style, "data-osechi-rules"));

const narrow = { breakpoints: { sm: "20em" } } as const;
const wide = { breakpoints: { sm: "30em" } } as const;

test.each<[string, Given[], number]>([
  ["no breakpoints", [{ theme: {} }], 0],
  ["breakpoints of its own", [{ theme: narrow }], 1],
  ["the breakpoints of the provider around it", [{ theme: narrow }, {}], 1],
  ["other breakpoints than the provider around it", [{ theme: narrow }, { theme: wide }], 2],
  [
    "the library's breakpoints inside a theme with its own",
    [{ theme: narrow }, { inherit: false }],
    1,
  ],
])("a provider with %s writes their rules when they are new", (_, providers, count) => {
  expect(stylesIn(markupUnder(providers)).filter((rules) => rules === "breakpoints")).toHaveLength(
    count,
  );
});

test("inherit={false} writes the library's tokens over those of a provider around it, and nothing with none around it", () => {
  const alone = { inherit: false, cssVariablesSelector: ".own" };
  expect(stylesIn(markupUnder([alone]))).toEqual([]);
  expect(stylesIn(markupUnder([{}, alone]))).toEqual(["theme"]);
});

test("the classes of the parts start with the prefix of the nearest provider that gives one", () => {
  const box = () => createComponent(library.Box, {});
  const app = { classNamesPrefix: "app" };
  expect(markupUnder([{}], box)).toContain("osechi-Box-root");
  expect(markupUnder([app], box)).toContain("app-Box-root");
  expect(markupUnder([app, {}], box)).toContain("app-Box-root");
  expect(markupUnder([app, { classNamesPrefix: "inner" }], box)).toContain("inner-Box-root");
});

test("a provider inside another refuses a colour scheme without an element to write it on, and names each prop that gave it", () => {
  expect(() => markupUnder([{}, { defaultColorScheme: "dark", forceColorScheme: "dark" }])).toThrow(
    "is given defaultColorScheme, forceColorScheme and no getRootElement",
  );
});
