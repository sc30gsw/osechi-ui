import { createComponent, type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type { BoxProps, SolixTheme } from "#/src/index.ts";
import { library } from "#/tests/built-library.ts";
import { classesOf, declarationsIn, type Element, elementsOf, valuesOf } from "#/tests/markup.ts";

function within(theme: SolixTheme | undefined, children: () => JSX.Element): () => JSX.Element {
  return () =>
    createComponent(library.SolixProvider, {
      theme,
      get children() {
        return children();
      },
    });
}

function rendered(tree: () => JSX.Element): Element[] {
  return elementsOf(renderToString(tree));
}

function partOf(elements: readonly Element[], stable: string): Element {
  const found = elements.find((element) => classesOf(element).includes(stable));
  if (found === undefined) throw new Error(`no element has the class ${stable}`);
  return found;
}

function styleOf(element: Element): Record<string, string> {
  return Object.fromEntries(declarationsIn(valuesOf(element, "style")[0]));
}

const box = (props: BoxProps) => () => createComponent(library.Box, props);

test("a Box with no provider gives its functions an empty theme, and a provider gives its own or passes on the outer one's", () => {
  const seen: unknown[] = [];
  const reading = box({ style: (theme: SolixTheme) => (seen.push(theme), undefined) });
  rendered(reading);
  rendered(within({ primaryColor: "grape" }, reading));
  rendered(within({ primaryColor: "grape" }, within(undefined, reading)));
  rendered(within({ primaryColor: "grape" }, within({ primaryColor: "teal" }, reading)));

  expect(seen).toEqual([
    {},
    { primaryColor: "grape" },
    { primaryColor: "grape" },
    { primaryColor: "teal" },
  ]);
});

test("on a part, vars sits over styles, and on the root the style sits over both", () => {
  const elements = rendered(() =>
    createComponent(library.Disclosure, {
      label: "Label",
      children: "Content",
      styles: { root: { "--a": "styles", "--b": "styles" }, summary: { "--a": "styles" } },
      vars: () => ({ root: { "--a": "vars", "--b": "vars" }, summary: { "--a": "vars" } }),
      style: [{ "--b": "style" }, () => "--c: style"],
    }),
  );

  expect(styleOf(partOf(elements, "solix-Disclosure-summary"))).toEqual({ "--a": "vars" });
  expect(styleOf(partOf(elements, "solix-Disclosure-root"))).toEqual({
    "--a": "vars",
    "--b": "style",
    "--c": "style",
  });
});

test("a Box that renders a library component gives it the vars as its style, not as a prop", () => {
  const elements = rendered(() =>
    createComponent(library.Box<typeof library.Button>, {
      component: library.Button,
      vars: () => ({ root: { "--button-height": "3rem" } }),
    }),
  );
  const button = partOf(elements, "solix-Button-root");

  expect(styleOf(button)["--button-height"]).toBe("3rem");
  expect(valuesOf(button, "vars")).toEqual([]);
});
