import { createComponent, type JSX, renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import type { ButtonProps, OsechiTheme, TabsProps } from "#/src/index.ts";
import { builtComponents, builtNamed, carriedComponents, library } from "#/tests/built-library.ts";
import { renderUnderTheme } from "#/tests/fixture-markup.ts";
import {
  labelledInputComponents,
  neededToRender,
  polymorphicComponents,
} from "#/tests/fixtures.ts";
import {
  classesOf,
  declarationsIn,
  elementCarrying,
  elementsOf,
  valuesOf,
} from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { Button, Card, Combobox, Link, OsechiProvider, Pill, Table, TextInput } = library;

function under(themes: readonly unknown[], children: () => JSX.Element): string {
  return renderToString(() =>
    themes.reduceRight<() => JSX.Element>(
      (inner, theme) => () =>
        createComponent(OsechiProvider, {
          theme: Object(theme),
          get children() {
            return inner();
          },
        }),
      children,
    )(),
  );
}

function variantOf(html: string): (string | true)[] {
  return valuesOf(elementCarrying(html, "osechi-Button-root"), "data-variant");
}

function themeOf(name: string, entry: unknown): OsechiTheme {
  return Object({ components: { [name]: entry } });
}

function mergedThemes(...themes: readonly OsechiTheme[]): OsechiTheme {
  return Object({ components: Object.assign({}, ...themes.map(({ components }) => components)) });
}

const light = themeOf("Button", { defaultProps: { variant: "light" } });

test("a prop's value comes from the consumer, then withProps, then the theme's defaultProps, then the component's own default, each filling what the one above leaves undefined, null or unset", () => {
  const Outline = Button.withProps({ variant: "outline" });
  const cases: [themes: OsechiTheme[], render: () => JSX.Element, variant: string][] = [
    [[], () => createComponent(Button, {}), "filled"],
    [[light], () => createComponent(Button, {}), "light"],
    [[light], () => createComponent(Button, { variant: undefined }), "light"],
    [[light], () => createComponent(Outline, {}), "outline"],
    [[light], () => createComponent(Outline, { variant: "subtle" }), "subtle"],
    [[light], () => createComponent(Outline, { variant: undefined }), "outline"],
    [[light], () => createComponent(Outline, Object({ variant: null })), "outline"],
    [[light], () => createComponent(Button.withProps(Object({ variant: null })), {}), "light"],
  ];

  for (const [themes, render, variant] of cases) {
    expect(variantOf(under(themes, render)), variant).toEqual([variant]);
  }
});

test("an inner provider's entry for a component replaces the outer provider's entry, and an inner theme without one keeps it", () => {
  const outer = themeOf("Button", { defaultProps: { variant: "light", "data-outer": "kept" } });
  const replaced = elementCarrying(
    under([outer, themeOf("Button", { defaultProps: { variant: "outline" } })], () =>
      createComponent(Button, {}),
    ),
    "osechi-Button-root",
  );
  const kept = elementCarrying(
    under([outer, themeOf("Center", { defaultProps: { inline: true } })], () =>
      createComponent(Button, {}),
    ),
    "osechi-Button-root",
  );

  expect(valuesOf(replaced, "data-variant")).toEqual(["outline"]);
  expect(valuesOf(replaced, "data-outer")).toEqual([]);
  expect(valuesOf(kept, "data-variant")).toEqual(["light"]);
  expect(valuesOf(kept, "data-outer")).toEqual(["kept"]);
});

test("a components value, an entry or one of its keys that is not a record writes nothing and throws nothing", async (context) => {
  const plain = under([{}], () => createComponent(Button, { children: "Save" }));
  const notARecord = fc.oneof(
    fc.constantFrom(undefined, null, 0, 5, "", "light", true, []),
    fc.func(fc.constant(undefined)),
  );
  await assertProperty(
    context,
    fc.property(
      fc.oneof(
        notARecord.map((components) => ({ components })),
        notARecord.map((entry) => themeOf("Button", entry)),
        fc
          .record({ defaultProps: notARecord, classes: notARecord, styles: notARecord })
          .map((entry) => themeOf("Button", entry)),
      ),
      (theme) => {
        expect(under([theme], () => createComponent(Button, { children: "Save" }))).toBe(plain);
      },
    ),
  );
});

test("withProps and a theme's defaultProps give a wrapped function component no key they give undefined or null, and change no prototype under an own __proto__ key", () => {
  const seen: string[][] = [];
  const Probe = (props: object) => {
    seen.push(Object.keys(props));
    return "probe";
  };
  const fixed: unknown = JSON.parse('{"__proto__": {"polluted": "yes"}, "data-null": null}');
  const Fixed = Button.withProps({ ...Object(fixed), "data-unset": undefined });
  under([themeOf("Button", { defaultProps: { "data-theme-unset": undefined } })], () =>
    createComponent(Fixed, Object({ component: Probe })),
  );

  expect(seen).not.toEqual([]);
  expect(seen.flat().filter((key) => /unset|null|__proto__/.test(key))).toEqual([]);
  expect(Reflect.get({}, "polluted")).toBeUndefined();
});

test("a classes function given through withProps runs as often as the same function given to the component", () => {
  const counted = () => {
    let calls = 0;
    const classes: ButtonProps["classes"] = () => {
      calls += 1;
      return { root: "counted" };
    };
    return { classes, calls: () => calls };
  };
  const direct = counted();
  const fixed = counted();
  under([], () =>
    createComponent(Button, Object({ component: library.Box, classes: direct.classes })),
  );
  under([], () =>
    createComponent(
      Button.withProps({ classes: fixed.classes }),
      Object({ component: library.Box }),
    ),
  );

  expect(fixed.calls()).toBe(direct.calls());
  expect(direct.calls()).toBeGreaterThan(0);
});

test("a theme's defaultProps and withProps give no value, defaultValue or onChange, so a caller's null still selects nothing", () => {
  const { Tabs } = library;
  const fixed = { defaultValue: "b", value: "b", onChange: () => undefined };
  const selectedIn = (html: string) =>
    elementsOf(html).flatMap(({ attributes }) =>
      attributes.some(([name, value]) => name === "aria-selected" && value === "true")
        ? attributes.flatMap(([name, value]) =>
            name === "id" && typeof value === "string" ? [value.replace(/.*-tab-/, "")] : [],
          )
        : [],
    );
  const twoTabs = (Root: (props: TabsProps) => JSX.Element, props: TabsProps) => () =>
    createComponent(Root, {
      ...props,
      get children() {
        return createComponent(Tabs.List, {
          get children() {
            return ["a", "b"].map((value) => createComponent(Tabs.Tab, { value, children: value }));
          },
        });
      },
    });
  const themed = themeOf("Tabs", { defaultProps: fixed });

  expect(selectedIn(under([themed], twoTabs(Tabs, { defaultValue: null }))), "theme").toEqual([]);
  expect(
    selectedIn(under([], twoTabs(Tabs.withProps(Object(fixed)), { defaultValue: null }))),
    "withProps",
  ).toEqual([]);
  expect(selectedIn(under([themed], twoTabs(Tabs, { defaultValue: "a" }))), "the caller's").toEqual(
    ["a"],
  );
});

test("a theme's defaultProps and withProps fill Accordion chevron, which holds no element, and no defaultValue", () => {
  const item = () =>
    createComponent(library.AccordionItem, {
      value: "a",
      get children() {
        return createComponent(library.AccordionControl, { children: "A" });
      },
    });
  const fromTheme = () =>
    createComponent(library.Accordion, {
      get children() {
        return item();
      },
    });
  const fromWithProps = () =>
    createComponent(library.Accordion.withProps({ chevron: "+" }), {
      get children() {
        return item();
      },
    });

  expect(
    under([themeOf("Accordion", { defaultProps: { chevron: "+" } })], fromTheme),
    "theme",
  ).toContain("+");
  expect(
    under([themeOf("Accordion", { defaultProps: { defaultValue: "a" } })], fromTheme),
    "a theme's defaultValue beside it",
  ).not.toContain('aria-expanded="true"');
  expect(under([], fromWithProps), "withProps").toContain("+");
  expect(
    under([], () =>
      createComponent(library.Accordion.withProps({}).withProps({ chevron: "CHAINPLUS" }), {
        get children() {
          return item();
        },
      }),
    ),
    "chained withProps",
  ).toContain("CHAINPLUS");
});

test("a theme's defaultProps and withProps give Accordion.Control no chevron, which holds an element", () => {
  const fromTheme = () =>
    createComponent(library.Accordion, {
      get children() {
        return createComponent(library.AccordionItem, {
          value: "a",
          get children() {
            return createComponent(library.AccordionControl, { children: "A" });
          },
        });
      },
    });
  const fromWithProps = (Control: typeof library.AccordionControl.withProps) => () =>
    createComponent(library.Accordion, {
      get children() {
        return createComponent(library.AccordionItem, {
          value: "a",
          get children() {
            return createComponent(Object(Control(Object({ chevron: "FromControl" }))), {
              children: "A",
            });
          },
        });
      },
    });

  expect(
    under([themeOf("AccordionControl", { defaultProps: { chevron: "FromControl" } })], fromTheme),
    "theme",
  ).not.toContain("FromControl");
  const { withProps } = library.AccordionControl;
  expect(under([], fromWithProps(withProps)), "withProps").not.toContain("FromControl");
  expect(under([], fromWithProps(withProps({}).withProps)), "chained withProps").not.toContain(
    "FromControl",
  );
});

test("a theme's defaultProps and withProps give Alert a title of text, and no title that is an element", () => {
  const alert = (Alert: typeof library.Alert | ReturnType<typeof library.Alert.withProps>) => () =>
    createComponent(Alert, { children: "Message" });
  const titled = (title: unknown) => [
    under([themeOf("Alert", { defaultProps: { title } })], alert(library.Alert)),
    under([], alert(library.Alert.withProps(Object({ title })))),
  ];

  for (const html of titled("Heading")) expect(html).toContain("Heading");
  for (const html of titled(["Heading"])) expect(html).not.toContain("Heading");
});

test("a theme's defaultProps and withProps give Blockquote a source of text, and no source that is an element, and withProps gives a Box the address of its quote", () => {
  const { Blockquote, Box } = library;
  const cited = (cite: unknown) => [
    under([themeOf("Blockquote", { defaultProps: { cite } })], () =>
      createComponent(Blockquote, { children: "Quote" }),
    ),
    under([], () => createComponent(Blockquote.withProps(Object({ cite })), { children: "Quote" })),
  ];

  for (const html of cited("Source")) expect(html).toContain("Source");
  for (const html of cited(["Source"])) expect(html).not.toContain("Source");
  const Quote = Box.withProps(Object({ component: "q", cite: "/source" }));
  expect(under([], () => createComponent(Quote, {}))).toContain('cite="/source"');
});

test("a theme's defaultProps and withProps give FileInput a placeholder of text, and no placeholder that is an element", () => {
  const { FileInput } = library;
  const shown = (placeholder: unknown) => [
    under([themeOf("FileInput", { defaultProps: { placeholder } })], () =>
      createComponent(FileInput, {}),
    ),
    under([], () => createComponent(FileInput.withProps(Object({ placeholder })), {})),
  ];

  for (const html of shown("Theme text")) expect(html).toContain("Theme text");
  for (const html of shown(["Theme text"])) expect(html).not.toContain("Theme text");
});

test("a theme's defaultProps and withProps give JsonInput the text of its error, and no error that is an element", () => {
  const { JsonInput } = library;
  const shown = (validationError: unknown) => [
    under([themeOf("JsonInput", { defaultProps: { validationError } })], () =>
      createComponent(JsonInput, { defaultValue: "{" }),
    ),
    under([], () =>
      createComponent(JsonInput.withProps(Object({ validationError })), { defaultValue: "{" }),
    ),
  ];

  for (const html of shown("Theme text")) expect(html).toContain("Theme text");
  for (const html of shown(["Theme text"])) expect(html).not.toContain("Theme text");
});

test("a title of false in withProps takes the theme's title off the button", () => {
  const Untitled = Button.withProps({ title: false });
  const titleOf = (render: () => JSX.Element) =>
    valuesOf(
      elementCarrying(
        under([themeOf("Button", { defaultProps: { title: "Save" } })], render),
        "osechi-Button-root",
      ),
      "title",
    );

  expect(
    titleOf(() => createComponent(Button, {})),
    "the theme's",
  ).toEqual(["Save"]);
  expect(
    titleOf(() => createComponent(Untitled, {})),
    "false",
  ).toEqual([]);
});

test("Alert's close button takes closeButtonLabel, then the aria-label the theme gives CloseButton, then Close, and passes over an empty one", () => {
  const nameUnder = (themes: readonly unknown[], closeButtonLabel?: string) =>
    valuesOf(
      elementCarrying(
        under(themes, () =>
          createComponent(library.Alert, { withCloseButton: true, closeButtonLabel }),
        ),
        "osechi-CloseButton-root",
      ),
      "aria-label",
    );
  const named = (label: string) => [
    themeOf("CloseButton", { defaultProps: { "aria-label": label } }),
  ];
  const namedOnTheRoot = (key: string) => [
    themeOf("CloseButton", { defaultProps: { attributes: { root: { [key]: "閉じる" } } } }),
  ];

  expect(nameUnder(named("閉じる")), "the theme's").toEqual(["閉じる"]);
  expect(nameUnder(named("閉じる"), ""), "an empty prop").toEqual(["閉じる"]);
  expect(nameUnder(named("閉じる"), "Dismiss"), "the prop").toEqual(["Dismiss"]);
  for (const key of ["aria-label", "ARIA-LABEL"]) {
    expect(nameUnder(namedOnTheRoot(key)), `the theme's ${key} on the root`).toEqual(["閉じる"]);
    expect(nameUnder(namedOnTheRoot(key), "Dismiss"), `the prop over ${key}`).toEqual(["Dismiss"]);
  }
  for (const blank of ["", " "]) {
    expect(nameUnder(named(blank)), `"${blank}" in the theme`).toEqual(["Close"]);
  }
  expect(nameUnder([], ""), "an empty prop and no theme").toEqual(["Close"]);
});

test("a theme's defaultProps and withProps give no children or section, and give a function as it is", () => {
  const elementsGiven = {
    children: "From a default",
    leftSection: "From a default",
    rightSection: "From a default",
  };
  const renderRoot = (root: object) => `rendered by renderRoot ${Object.keys(root).length > 0}`;
  const themed = themeOf("TabsTab", { defaultProps: elementsGiven });
  const tab = (Tab: (props: object) => JSX.Element) => () =>
    createComponent(library.Tabs, {
      get children() {
        return createComponent(Tab, { value: "a" });
      },
    });

  expect(under([themed], tab(Object(library.TabsTab))), "theme").not.toContain("From a default");
  expect(
    under([], tab(Object(library.TabsTab.withProps(Object(elementsGiven))))),
    "withProps",
  ).not.toContain("From a default");
  expect(
    under([themeOf("Button", { defaultProps: { renderRoot } })], () => createComponent(Button, {})),
  ).toContain("rendered by renderRoot true");
  expect(under([], () => createComponent(Button.withProps({ renderRoot }), {}))).toContain(
    "rendered by renderRoot true",
  );
});

test("a longhand a consumer's styles give after a shorthand follows that shorthand even when the theme's styles gave the longhand first", () => {
  const themed = themeOf("Button", { styles: { root: { "padding-left": "1rem" } } });
  const root = elementCarrying(
    under([themed], () =>
      createComponent(Button, {
        styles: { root: { padding: "0", "padding-left": "2rem" } },
      }),
    ),
    "osechi-Button-root",
  );
  const declared = declarationsIn(valuesOf(root, "style")[0]).filter(
    ([property]) => property === "padding" || property === "padding-left",
  );

  expect(declared).toEqual([
    ["padding", "0"],
    ["padding-left", "2rem"],
  ]);
});

test.each(labelledInputComponents)(
  "a theme's defaultProps for InputWrapper style the root of a %s once and those for Input style only the Input in it, and both give the field their size",
  (name) => {
    const defaultProps = {
      w: "50%",
      class: "from-class",
      classes: { root: "from-classes" },
      style: { "--from": "style" },
      mod: { themed: true },
      attributes: { root: { title: "from-attributes" } },
      size: "lg",
    };
    const stylingOn = (html: string, stable: string) => {
      const element = elementCarrying(html, stable);
      return {
        classes: classesOf(element).filter((found) => found.startsWith("from-")),
        style: declarationsIn(valuesOf(element, "style")[0])
          .map(([, value]) => value)
          .filter((value) => ["50%", "style"].includes(value)),
        mod: valuesOf(element, "data-themed").length,
        title: valuesOf(element, "title"),
        size: valuesOf(element, "data-size"),
      };
    };
    const onlySize = { classes: [], style: [], mod: 0, title: [], size: ["lg"] };
    const styled = {
      classes: ["from-class", "from-classes"],
      style: ["50%", "style"],
      mod: 1,
      title: ["from-attributes"],
      size: ["lg"],
    };

    const sorted = ({ classes, style, ...rest }: ReturnType<typeof stylingOn>) => ({
      ...rest,
      classes: classes.toSorted(),
      style: style.toSorted(),
    });

    const expectStyling = (entry: string, onTheRoot: object, onTheInput: object) => {
      const html = under([themeOf(entry, { defaultProps })], () =>
        createComponent(builtNamed(name), { label: "Name", ...neededToRender(name) }),
      );
      expect(sorted(stylingOn(html, `osechi-${name}-root`)), `${entry}, on the root`).toEqual(
        onTheRoot,
      );
      expect(sorted(stylingOn(html, "osechi-Input-root")), `${entry}, on the Input`).toEqual(
        onTheInput,
      );
    };

    expectStyling("Input", onlySize, styled);
    expectStyling("InputWrapper", styled, onlySize);
  },
);

test.each(labelledInputComponents)(
  "a theme's defaultProps for InputWrapper style the label of a %s, and each prop its own entry gives replaces theirs on the root and on the label",
  (name) => {
    const stylingFrom = (from: string, w: string) => ({
      w,
      class: `${from}-class`,
      classes: { root: `${from}-root`, label: `${from}-label` },
      style: { "--style": from },
      styles: { label: { "--styles": from } },
      vars: () => ({ label: { "--vars": from } }),
      mod: { [from]: true },
      attributes: { root: { title: from }, label: { title: from } },
    });
    const partsUnder = (theme: OsechiTheme) => {
      const html = under([theme], () =>
        createComponent(builtNamed(name), { label: "Name", ...neededToRender(name) }),
      );
      return ["root", "label"].map((part) => {
        const element = elementCarrying(html, `osechi-${name}-${part}`);
        return {
          classes: classesOf(element)
            .filter((found) => /^(?:wrapper|own)-/.test(found))
            .toSorted(),
          style: declarationsIn(valuesOf(element, "style")[0])
            .map(([, value]) => value)
            .filter((value) => ["50%", "wrapper", "own"].includes(value)),
          mods: ["data-wrapper", "data-own"].filter((mod) => valuesOf(element, mod).length > 0),
          title: valuesOf(element, "title"),
        };
      });
    };
    const styledBy = (from: string, width: readonly string[]) => [
      {
        classes: [`${from}-class`, `${from}-root`],
        style: [...width, from],
        mods: [`data-${from}`],
        title: [from],
      },
      { classes: [`${from}-label`], style: [from, from], mods: [], title: [from] },
    ];
    const wrapper = themeOf("InputWrapper", { defaultProps: stylingFrom("wrapper", "50%") });

    expect(partsUnder(wrapper), "InputWrapper alone").toEqual(styledBy("wrapper", ["50%"]));
    expect(
      partsUnder(
        mergedThemes(wrapper, themeOf(name, { defaultProps: stylingFrom("own", "inherit") })),
      ),
      `InputWrapper under ${name}`,
    ).toEqual(styledBy("own", []));
  },
);

test.each(labelledInputComponents)(
  "the attributes a theme's defaultProps for InputWrapper give reach the input in a field made by %s, under those its own entry and the consumer give",
  (name) => {
    const attributesUnder = (own: object, given: object) => {
      const theme = mergedThemes(
        themeOf("InputWrapper", { defaultProps: { dir: "rtl", title: "T", "data-x": "1" } }),
        themeOf(name, { defaultProps: own }),
      );
      const html = under([theme], () =>
        createComponent(builtNamed(name), { label: "L", ...neededToRender(name), ...given }),
      );
      const input = elementCarrying(html, "osechi-Input-input");
      return ["dir", "title", "data-x"].map((attribute) => valuesOf(input, attribute));
    };

    expect(attributesUnder({}, {})).toEqual([["rtl"], ["T"], ["1"]]);
    expect(attributesUnder({ title: "own" }, { dir: "ltr" })).toEqual([["ltr"], ["own"], ["1"]]);
  },
);

function rootStyle(styles: Record<string, string>, props: ButtonProps): [string, string][] {
  const html = under([themeOf("Button", { styles: { root: styles } })], () =>
    createComponent(Button, props),
  );
  return declarationsIn(valuesOf(elementCarrying(html, "osechi-Button-root"), "style")[0]).filter(
    ([property]) => !property.startsWith("--"),
  );
}

test.each<[string, Record<string, string>, ButtonProps, [string, string][]]>([
  ["the same property", { color: "red" }, { c: "#00f" }, []],
  [
    "a side of the property the theme gives",
    { padding: "1px" },
    { pt: "2rem" },
    [
      ["padding", "1px"],
      ["padding-top", "2rem"],
    ],
  ],
  [
    "the property of the side the theme gives",
    { "padding-top": "1px" },
    { p: "2rem", pl: "3rem" },
    [],
  ],
  ["inset over top", { top: "1px" }, { inset: 0 }, []],
  [
    "the padding and a side of it for each width",
    { "padding-left": "1px" },
    { p: 32, pt: { base: 48 } },
    [],
  ],
  [
    "a side named by the direction of the text",
    { "margin-inline-start": "1px" },
    { ml: "2rem" },
    [
      ["margin-inline-start", "1px"],
      ["margin-left", "2rem"],
    ],
  ],
  [
    "a side in each way of naming it, in the order without a theme",
    { "margin-inline-start": "1px" },
    { ml: "1rem", ms: "2rem" },
    [
      ["margin-left", "1rem"],
      ["margin-inline-start", "2rem"],
    ],
  ],
  ["a width by its other name", { "inline-size": "1px" }, { w: "2rem" }, []],
  [
    "a border leaves the radius",
    { "border-color": "red", "border-top-left-radius": "1px" },
    { bd: "1px solid blue" },
    [["border-top-left-radius", "1px"]],
  ],
  ["another property stays a class", { color: "red" }, { p: "2rem" }, [["color", "red"]]],
  [
    "a value for each width leaves the theme's",
    { color: "red" },
    { c: { base: "blue" } },
    [["color", "red"]],
  ],
  [
    "styles of the component itself",
    { color: "red" },
    { c: "blue", styles: { root: { color: "green" } } },
    [["color", "green"]],
  ],
  [
    "style of the component itself",
    { color: "red" },
    { c: "blue", style: { color: "green" } },
    [["color", "green"]],
  ],
])("a style prop against the theme's styles: %s", (_, styles, props, declared) => {
  expect(rootStyle(styles, props)).toEqual(declared);
});

test.each<[string, string, () => JSX.Element, string, string[]]>([
  ["Link", "Text", () => createComponent(Link, { c: "blue" }), "osechi-Link-root", ["color"]],
  [
    "Card",
    "Paper",
    () => createComponent(Card, { bg: "blue" }),
    "osechi-Card-root",
    ["background"],
  ],
  [
    "TextInput",
    "InputBase",
    () => createComponent(TextInput, { mt: "2rem" }),
    "osechi-TextInput-root",
    ["margin-top"],
  ],
  [
    "Table.ScrollContainer",
    "ScrollArea",
    () => createComponent(Table.ScrollContainer, { minWidth: 100, p: "2rem" }),
    "osechi-TableScrollContainer-root",
    ["padding"],
  ],
])(
  "a style prop on a %s wins over the theme's styles for the %s it is made of",
  (_, inner, render, root, properties) => {
    const styled = (theme: OsechiTheme) =>
      declarationsIn(valuesOf(elementCarrying(under([theme], render), root), "style")[0])
        .map(([property]) => property)
        .filter((property) => properties.includes(property));
    const styles = Object.fromEntries(properties.map((property) => [property, "red"]));
    expect(styled(themeOf(inner, { styles: { root: styles } }))).toEqual([]);
  },
);

test("the w of a Combobox.Dropdown wins over the width the theme gives it", () => {
  const styled = (theme: OsechiTheme, props: { w?: number }) =>
    declarationsIn(
      valuesOf(
        elementCarrying(
          under([theme], () =>
            createComponent(Combobox, {
              withinPortal: false,
              get children() {
                return createComponent(Combobox.Dropdown, props);
              },
            }),
          ),
          "osechi-Combobox-dropdown",
        ),
        "style",
      )[0],
    ).filter(([property]) => property === "width");
  const themes = [
    themeOf("Combobox", { styles: { dropdown: { width: "300px" } } }),
    themeOf("ComboboxDropdown", { styles: { root: { width: "300px" } } }),
  ];
  for (const theme of themes) {
    expect(styled(theme, {})).toEqual([["width", "300px"]]);
    expect(styled(theme, { w: 200 })).toEqual([]);
  }
});

const hidden = [
  [{ hiddenFrom: "md" }, "var(--sx-hidden,flex)"],
  [{ lightHidden: true }, "var(--sx-light-hidden,flex)"],
] as const;

test.each<[string, string, string, (props: (typeof hidden)[number][0]) => JSX.Element]>([
  ["Link", "Text", "osechi-Link-root", (props) => createComponent(Link, props)],
  [
    "Table.ScrollContainer",
    "ScrollArea",
    "osechi-TableScrollContainer-root",
    (props) => createComponent(Table.ScrollContainer, { minWidth: 100, ...props }),
  ],
])(
  "hiddenFrom and lightHidden on a %s hide it over a display the theme's styles give %s",
  (_, inner, root, render) => {
    for (const [props, display] of hidden) {
      const html = under([themeOf(inner, { styles: { root: { display: "flex" } } })], () =>
        render(props),
      );
      const displays = declarationsIn(valuesOf(elementCarrying(html, root), "style")[0]).filter(
        ([property]) => property === "display",
      );
      expect(displays).toEqual([["display", display]]);
    }
  },
);

test("the theme's styles for CloseButton reach the one that removes a Pill", () => {
  const html = under(
    [themeOf("CloseButton", { styles: { root: { color: "red", "font-size": "9px" } } })],
    () => createComponent(Pill, { withRemoveButton: true }),
  );
  expect(declarationsIn(valuesOf(elementCarrying(html, "osechi-Pill-remove"), "style")[0])).toEqual(
    expect.arrayContaining([
      ["color", "red"],
      ["font-size", "9px"],
    ]),
  );
});

test("among components that are always the same element, a theme's activeClassName is on buttons alone and changes nothing where it is on none", () => {
  const fixed = builtComponents.filter(
    (name) =>
      !polymorphicComponents.includes(name) &&
      !polymorphicComponents.includes(carriedComponents[name]?.carrier ?? name),
  );
  const changed = fixed.filter((name) => {
    const html = renderUnderTheme(name, { activeClassName: "own-active" }, {});
    const pressable = elementsOf(html).filter((element) =>
      classesOf(element).includes("own-active"),
    );
    return pressable.length === 0
      ? html !== renderUnderTheme(name, {}, {})
      : pressable.some(({ tag }) => tag !== "button");
  });
  expect(changed).toEqual([]);
});

test("a theme's activeClassName is on a Badge drawn by a component of the app, and not on one drawn as a section", () => {
  const Own = (props: object) => createComponent(library.Box, Object(props));
  const carries = (component: unknown) =>
    under([{ activeClassName: "own-active" }], () =>
      createComponent(library.Badge, Object({ component, children: "New" })),
    ).includes("own-active");
  expect(carries(Own)).toBe(true);
  expect(carries("section")).toBe(false);
});
