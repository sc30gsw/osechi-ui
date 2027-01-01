import { createComponent, type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type { BoxProps, OsechiTheme } from "#/src/index.ts";
import { library } from "#/tests/built-library.ts";
import { classesOf, declarationsIn, type Element, elementsOf, valuesOf } from "#/tests/markup.ts";

function within(theme: OsechiTheme | undefined, children: () => JSX.Element): () => JSX.Element {
  return () =>
    createComponent(library.OsechiProvider, {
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

test("a Box with no provider gives its functions an empty theme, and a provider over another gives the outer theme with its own keys over it", () => {
  const seen: unknown[] = [];
  const reading = box({ style: (theme: OsechiTheme) => (seen.push(theme), undefined) });
  rendered(reading);
  rendered(within({ primaryColor: "grape" }, reading));
  rendered(within({ primaryColor: "grape" }, within(undefined, reading)));
  rendered(within({ primaryColor: "grape" }, within(JSON.parse("null"), reading)));
  rendered(within({ primaryColor: "grape" }, within({ primaryColor: "teal" }, reading)));
  rendered(within({ primaryColor: "grape" }, within({ fontFamily: "serif" }, reading)));

  expect(seen).toEqual([
    {},
    { primaryColor: "grape" },
    { primaryColor: "grape" },
    { primaryColor: "grape" },
    { primaryColor: "teal" },
    { primaryColor: "grape", fontFamily: "serif", headings: { fontFamily: "serif" } },
  ]);
});

test("on a part, vars sits over styles, and on the root the style sits over both", () => {
  const elements = rendered(() =>
    createComponent(library.Button, {
      children: "Label",
      styles: { root: { "--a": "styles", "--b": "styles" }, label: { "--a": "styles" } },
      vars: () => ({ root: { "--a": "vars", "--b": "vars" }, label: { "--a": "vars" } }),
      style: [{ "--b": "style" }, () => "--c: style"],
    }),
  );

  expect(styleOf(partOf(elements, "osechi-Button-label"))).toEqual({ "--a": "vars" });
  expect(styleOf(partOf(elements, "osechi-Button-root"))).toEqual({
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
  const button = partOf(elements, "osechi-Button-root");

  expect(styleOf(button)["--button-height"]).toBe("3rem");
  expect(valuesOf(button, "vars")).toEqual([]);
});

test("a Box that renders a library component gives classes and styles only its own props", () => {
  const seen: unknown[] = [];
  const elements = rendered(() =>
    createComponent(library.Box<typeof library.Button>, {
      component: library.Button,
      variant: "light",
      classes: (_theme, props) => {
        seen.push(Reflect.get(props, "variant"));
        return { root: `variant-${String(Reflect.get(props, "variant"))}` };
      },
      styles: (_theme, props) => ({
        root: Reflect.get(props, "variant") === "light" ? { color: "red" } : { background: "blue" },
      }),
    }),
  );
  const button = partOf(elements, "osechi-Button-root");

  expect(classesOf(button).filter((name) => name.startsWith("variant-"))).toEqual([
    "variant-light",
  ]);
  expect(seen.every((variant) => variant === "light")).toBe(true);
  expect(styleOf(button).background).toBeUndefined();
  expect(styleOf(button).color).toBe("red");
});

test("a function given to a component inside a nested provider receives the outer theme with the inner one over it", () => {
  const seen: OsechiTheme[] = [];
  rendered(
    within({ primaryColor: "grape", headings: { fontFamily: "serif" } }, () =>
      createComponent(library.OsechiProvider, {
        theme: { headings: { fontFamily: "monospace" }, fontFamily: "sans-serif" },
        get children() {
          return createComponent(library.Box, {
            classes: (theme) => {
              seen.push(theme);
              return {};
            },
          });
        },
      }),
    ),
  );

  expect(seen.length).toBeGreaterThan(0);
  expect(seen[0]).toEqual({
    primaryColor: "grape",
    fontFamily: "sans-serif",
    headings: { fontFamily: "monospace" },
  });
});

test("an own __proto__ key of a nested theme is data, not a prototype", () => {
  const seen: OsechiTheme[] = [];
  const inner: OsechiTheme = JSON.parse('{"__proto__":{"polluted":1},"fontFamily":"serif"}');
  rendered(
    within({ primaryColor: "grape" }, () =>
      createComponent(library.OsechiProvider, {
        theme: inner,
        get children() {
          return createComponent(library.Box, {
            classes: (theme) => {
              seen.push(theme);
              return {};
            },
          });
        },
      }),
    ),
  );

  expect(Object.hasOwn(seen[0], "__proto__")).toBe(true);
  expect(Reflect.get(seen[0], "polluted")).toBeUndefined();
  expect(seen[0].fontFamily).toBe("serif");
});

test("a nested theme key given undefined or null leaves the outer value, at both levels, but a null in other replaces it", () => {
  const seen: OsechiTheme[] = [];
  const reading = box({ style: (theme: OsechiTheme) => (seen.push(theme), undefined) });
  rendered(
    within(
      { fontFamily: "serif", spacing: { md: "20px" }, other: { banner: "New", hero: "8rem" } },
      () =>
        createComponent(library.OsechiProvider, {
          theme: {
            fontFamily: undefined,
            spacing: { md: null, lg: "30px" },
            other: { banner: null, hero: undefined },
          },
          get children() {
            return reading();
          },
        }),
    ),
  );

  expect(seen).toEqual([
    {
      fontFamily: "serif",
      headings: { fontFamily: "serif" },
      spacing: { md: "20px", lg: "30px" },
      other: { banner: null, hero: "8rem" },
    },
  ]);
});

test("a Box whose component is a function gives it no classes or styles when none is given", () => {
  const received: [unknown, unknown][] = [];
  rendered(() =>
    createComponent(library.Box<(props: object) => JSX.Element>, {
      component: (props: object) => {
        received.push([Reflect.get(props, "classes"), Reflect.get(props, "styles")]);
        return "";
      },
    }),
  );

  expect(received).toEqual([[undefined, undefined]]);
});

test("a Box whose component is a function calls the consumer's styles and vars once each time that function reads its styles", () => {
  const calls = { styles: 0, vars: 0 };
  const read: unknown[] = [];
  rendered(() =>
    createComponent(library.Box<(props: object) => JSX.Element>, {
      styles: () => {
        calls.styles += 1;
        return { root: { color: "red" }, label: { color: "blue" }, section: { margin: 0 } };
      },
      vars: () => {
        calls.vars += 1;
        return { root: { "--a": "1" }, inner: { "--b": "2" } };
      },
      component: (props: object) => {
        const before = { ...calls };
        read.push(Reflect.get(props, "styles"));
        read.push({ styles: calls.styles - before.styles, vars: calls.vars - before.vars });
        return "";
      },
    }),
  );

  expect(read).toEqual([
    {
      root: { color: "red", "--a": "1" },
      label: { color: "blue" },
      section: { margin: 0 },
      inner: { "--b": "2" },
    },
    { styles: 1, vars: 1 },
  ]);
});

test("a Grid's classes function for col receives the Grid's theme on each Grid.Col, not the nearest provider's", () => {
  const seen: unknown[] = [];
  rendered(
    within({ primaryColor: "grape" }, () =>
      createComponent(library.Grid, {
        classes: (theme: OsechiTheme) => {
          seen.push(theme.primaryColor);
          return { col: `col-${String(theme.primaryColor)}` };
        },
        get children() {
          return createComponent(library.OsechiProvider, {
            theme: { primaryColor: "teal" },
            get children() {
              return createComponent(library.GridCol, {});
            },
          });
        },
      }),
    ),
  );

  expect(seen.length).toBeGreaterThan(0);
  expect(seen.every((primary) => primary === "grape")).toBe(true);
});

const notAttributeNames = { "": 0, "a b": 1, "a=b": 2, 'a"b': 3 };

const attributeNamesOf = (element: Element) =>
  element.attributes
    .map(([name]) => name)
    .filter((name) => name !== "_hk")
    .sort();

test("a Box with classes and styles as functions still writes no key of its root attributes that is not an attribute name", () => {
  const [root] = rendered(
    box({
      classes: () => ({ root: "from-function" }),
      styles: () => ({ root: { "--a": "styles" } }),
      attributes: { root: { ...notAttributeNames, "data-kept": "y" } },
    }),
  );

  expect(root && classesOf(root)).toContain("from-function");
  expect(root && attributeNamesOf(root)).toEqual(["class", "data-kept", "style"]);
});

test("each Grid.Col writes no key of the Grid's attributes for col that is not an attribute name", () => {
  const colOf = (attributes: Record<string, string | number>) =>
    partOf(
      rendered(() =>
        createComponent(library.Grid, {
          classes: () => ({ col: "from-function" }),
          attributes: { col: attributes },
          get children() {
            return createComponent(library.GridCol, {});
          },
        }),
      ),
      "osechi-GridCol-root",
    );
  const col = colOf({ ...notAttributeNames, "data-kept": "y" });

  expect(classesOf(col)).toContain("from-function");
  expect(attributeNamesOf(col)).toEqual(attributeNamesOf(colOf({ "data-kept": "y" })));
  expect(valuesOf(col, "data-kept")).toEqual(["y"]);
});

test("a Modal takes styles and vars as functions of the theme on its parts", () => {
  const elements = rendered(
    within({ primaryColor: "grape" }, () =>
      createComponent(library.Modal, {
        withinPortal: false,
        label: "Label",
        opened: true,
        styles: (theme) => ({ root: { "--a": "styles", "--b": theme.primaryColor ?? "" } }),
        vars: (theme) => ({
          root: { "--a": "vars" },
          body: { "--c": theme.primaryColor ?? "" },
        }),
        attributes: { root: { "data-kept": "y" } },
      }),
    ),
  );
  const dialog = partOf(elements, "osechi-Modal-root");

  expect(styleOf(dialog)).toMatchObject({ "--a": "vars", "--b": "grape" });
  expect(styleOf(partOf(elements, "osechi-Modal-body"))).toEqual({ "--c": "grape" });
  expect(valuesOf(dialog, "data-kept")).toEqual(["y"]);
});

test("a Container's vars sit over its own --container-size, and its size from the scale still writes data-size", () => {
  const [root] = rendered(() =>
    createComponent(library.Container, {
      size: "xs",
      vars: (_, props) => ({ root: { "--container-size": `calc(2 * ${String(props.size)})` } }),
    }),
  );

  expect(root && valuesOf(root, "data-size")).toEqual(["xs"]);
  expect(root && styleOf(root)["--container-size"]).toBe("calc(2 * xs)");
});

test("a size that the theme adds to one scale names a token of that scale and of no other", () => {
  const [root] = rendered(
    within({ spacing: { huge: "9rem" } }, box({ p: "huge", fz: "huge" })),
  ).filter((element) => valuesOf(element, "style").length > 0);
  if (root === undefined) throw new Error("the Box has no style.");
  const written = Object.values(styleOf(root));
  expect(written).toContain("var(--osechi-spacing-huge)");
  expect(written).toContain("huge");
  expect(written).not.toContain("var(--osechi-font-size-huge)");
});
