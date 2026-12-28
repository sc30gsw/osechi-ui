import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { LIBRARY_CLASS_PREFIX } from "#/build-pipeline.mjs";
import type { BoxProps } from "#/src/index.ts";
import { type ConsumerProps, library } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import {
  classesOf,
  declarationsIn,
  type Element,
  elementsOf,
  rootElementOf,
  valuesOf,
} from "#/tests/markup.ts";

const resolvedCases: [
  what: string,
  props: BoxProps,
  classes: string[],
  style: Record<string, string>,
][] = [
  ["a number is pixels, written in rem", { mt: 16 }, ["sx-mt"], { "--sx-mt": "1rem" }],
  [
    "a colour scale key reads its token",
    { bg: "error" },
    ["sx-bg"],
    { "--sx-bg": "var(--osechi-color-error)" },
  ],
  [
    "a CSS-wide keyword sets the property itself, through a class of its own and no custom property",
    { c: "initial", pos: "inherit" },
    ["sx-c-initial", "sx-pos-inherit"],
    {},
  ],
  [
    "inherit on an inherited property and initial on another are unset, so each passes through its custom property and needs no class",
    { c: "inherit", ta: "inherit", pos: "initial" },
    ["sx-c", "sx-pos", "sx-ta"],
    { "--sx-c": "unset", "--sx-ta": "unset", "--sx-pos": "unset" },
  ],
  [
    "-moz-initial is initial, and a keyword in any case and with spaces around it is the keyword",
    { ta: "-moz-initial", ff: " Revert-Layer " },
    ["sx-ff-revert-layer", "sx-ta-initial"],
    {},
  ],
  [
    "a keyword at a breakpoint takes the class of that breakpoint's keyword",
    { ta: { base: "center", md: "initial" } },
    ["sx-ta", "sx-ta-md-initial"],
    { "--sx-ta": "center" },
  ],
  [
    "unset passes through its custom property, which then leaves the property unset",
    { ta: { base: "center", md: "unset" } },
    ["sx-ta", "sx-ta-md"],
    { "--sx-ta": "center", "--sx-ta-md": "unset" },
  ],
  [
    "an alias given beside the prop it aliases wins, as its keyword does",
    { ms: 4, mis: "inherit" },
    ["sx-ms-inherit"],
    {},
  ],
  [
    "a number for a property that is not a length stays a number",
    { opacity: 0.5 },
    ["sx-opacity"],
    { "--sx-opacity": "0.5" },
  ],
  [
    "a responsive value sets its base and each breakpoint it names",
    { p: { base: "xs", md: "lg" } },
    ["sx-p", "sx-p-md"],
    {
      "--sx-p": "var(--osechi-spacing-xs)",
      "--sx-p-md": "var(--osechi-spacing-lg)",
    },
  ],
  [
    "an alias sets the class and property of the prop it aliases",
    { mis: 8 },
    ["sx-ms"],
    { "--sx-ms": "0.5rem" },
  ],
  ["hiddenFrom adds its class and no property", { hiddenFrom: "md" }, ["sx-hidden-from-md"], {}],
  ["lightHidden adds its class and no property", { lightHidden: true }, ["sx-light-hidden"], {}],
  ["darkHidden adds its class and no property", { darkHidden: true }, ["sx-dark-hidden"], {}],
  ["lightHidden false adds nothing", { lightHidden: false }, [], {}],
  [
    "null is the same as leaving the prop out",
    { mt: null, p: { base: null, md: 4 }, hiddenFrom: null, darkHidden: null },
    ["sx-p-md"],
    { "--sx-p-md": "0.25rem" },
  ],
  ["a value that holds a semicolon is dropped", { c: "red; background: blue" }, [], {}],
  [
    "a value that holds a brace is dropped at its own breakpoint only",
    { m: { base: "1px}", md: "{", lg: 4 } },
    ["sx-m-lg"],
    { "--sx-m-lg": "0.25rem" },
  ],
];

test.each(resolvedCases)(
  "Box: %s",
  { tags: ["rule:lighthidden-darkhidden-hide"] },
  (_, props, expectedClasses, expectedStyle) => {
    const root = rootElementOf(render("Box", props));

    expect(
      classesOf(root)
        .filter((found) => found.startsWith(`${LIBRARY_CLASS_PREFIX}-`))
        .sort(),
    ).toEqual([...expectedClasses].sort());
    expect(Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]))).toEqual(expectedStyle);
  },
);

function wrappedElement(html: string, tag: string): Element {
  const found = elementsOf(html).find((element) => element.tag === tag);
  if (found === undefined) throw new Error(`no <${tag}> in ${html}`);
  return found;
}

test("Box hands attributes to the library component it renders, so TextInput's own type sits over the input's attributes", () => {
  const input = wrappedElement(
    render("Box", { component: library.TextInput, attributes: { input: { type: "password" } } }),
    "input",
  );

  expect(valuesOf(input, "type")).toEqual(["text"]);
});

test("Box hands attributes to the library component it renders, so Modal's title keeps the id its dialog names", () => {
  const html = render("Box", {
    component: library.Modal,
    withinPortal: false,
    opened: true,
    label: "Dialog",
    attributes: { title: { id: "elsewhere" } },
  });
  const dialog = elementsOf(html).find((element) => valuesOf(element, "role")[0] === "dialog");
  if (dialog === undefined) throw new Error(`no dialog in ${html}`);
  const heading = wrappedElement(html, "h2");

  expect(valuesOf(heading, "id")).not.toEqual(["elsewhere"]);
  expect(valuesOf(dialog, "aria-labelledby")).toEqual(valuesOf(heading, "id"));
});

test("Box hands attributes to the library component it renders, so a tab keeps the id its panel names", () => {
  const html = renderToString(() =>
    createComponent(library.Tabs, {
      id: "tabs",
      defaultValue: "a",
      get children() {
        return createComponent(library.Tabs.List, {
          "aria-label": "Sections",
          get children() {
            return createComponent(library.Box<typeof library.Tabs.Tab>, {
              component: library.Tabs.Tab,
              value: "a",
              attributes: { root: { id: "from-attributes" } },
              children: "A",
            });
          },
        });
      },
    }),
  );

  expect(valuesOf(wrappedElement(html, "button"), "id")).toEqual(["tabs-tab-a"]);
});

const rootDataCases: [what: string, props: ConsumerProps][] = [
  ["a plain div", {}],
  ["a Box", { component: library.Box }],
  ["a Center", { component: library.Center }],
];

test.each(rootDataCases)(
  "Box's root attributes sit over its variant and mod when it renders %s",
  (_, props) => {
    const root = rootElementOf(
      render("Box", {
        ...props,
        variant: "x",
        mod: { a: "1" },
        attributes: { root: { "data-variant": "y", "data-a": "2" } },
      }),
    );

    expect([valuesOf(root, "data-variant"), valuesOf(root, "data-a")]).toEqual([["y"], ["2"]]);
  },
);

const notAttributeNames = { "": 0, "a b": 1, "a=b": 2, 'a"b': 3, "data-a b": 4 };

const attributeNamesOf = (element: Element) =>
  element.attributes
    .map(([name]) => name)
    .filter((name) => name !== "_hk")
    .sort();

test("the server writes no key of a Box's root attributes that is not an attribute name, as the browser does not", () => {
  const root = rootElementOf(
    render("Box", { attributes: { root: { ...notAttributeNames, "data-kept": "y" } } }),
  );

  expect(attributeNamesOf(root)).toEqual(["class", "data-kept"]);
});

test("the server writes no prop given to a Box whose name is not an attribute name, as the browser does not", () => {
  const root = rootElementOf(render("Box", { ...notAttributeNames, "data-kept": "y" }));

  expect(attributeNamesOf(root)).toEqual(["class", "data-kept"]);
});
