import { expect, test } from "vite-plus/test";
import {
  type Around,
  builtStableClass,
  renderBuilt,
  renderBuiltUnder,
  renderBuiltWithin,
} from "#/tests/built-library.ts";
import { components, fixtures } from "#/tests/fixtures.ts";
import { elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

const withoutKeys = (html: string) => html.replace(/ class="[^"]*"/g, "").replace(/ _hk=\w+/g, "");

const rootAttributes = (props: Record<string, unknown>) =>
  Object.fromEntries(
    rootElementOf(renderBuilt("Box", props)).attributes.filter(
      ([name]) => name !== "class" && name !== "_hk",
    ),
  );

test.each([
  ["innerHTML", "<img src=x>"],
  ["textContent", "text"],
  ["innerText", "text"],
  ["children", "text"],
  ["ref", "text"],
])("an attributes entry named %s leaves the children in place", (key, value) => {
  expect(
    withoutKeys(renderBuilt("Box", { children: "real", attributes: { root: { [key]: value } } })),
  ).toBe("<div>real</div>");
});

test.each([
  ["a function", () => "v"],
  ["a symbol", Symbol("s")],
  ["a list", ["v"]],
  ["null", null],
])("an attributes value that is %s writes nothing", (_, value) => {
  expect(rootAttributes({ attributes: { root: { "data-given": value, title: value } } })).toEqual(
    {},
  );
});

test("an attributes value that is a string, a number or a boolean is written", () => {
  expect(
    rootAttributes({
      attributes: { root: { "data-text": "v", "data-number": 1, hidden: true, title: "" } },
    }),
  ).toEqual({ "data-text": "v", "data-number": "1", hidden: true, title: true });
});

test("a loading Button keeps its own aria-busy, in whatever case the prop is given", () => {
  for (const name of ["aria-busy", "ARIA-BUSY"]) {
    const { attributes } = rootElementOf(renderBuilt("Button", { loading: true, [name]: "false" }));
    expect(attributes.filter(([key]) => key.toLowerCase() === "aria-busy")).toEqual([
      ["aria-busy", "true"],
    ]);
  }
});

const fixturesByName = new Map(components);

const propsOf = (name: string) => fixtures[name as keyof typeof fixtures].props;

const propsToDraw = (name: string, part: string) => {
  const drawnWith: Readonly<Record<string, object>> = fixturesByName.get(name)?.drawnWith ?? {};
  return { ...propsOf(name), ...drawnWith[part] };
};

const aroundOf = (name: string): Around | undefined => {
  const { within, carrier, carrierProps } = fixturesByName.get(name) ?? {};
  if (within !== undefined) return { carrier: within, props: {} };
  if (carrier === undefined || carrierProps === undefined) return undefined;
  return { carrier, props: carrierProps };
};

const renderedToDraw = (name: string, part: string, given: Record<string, unknown> = {}) => {
  const props = { ...propsToDraw(name, part), ...given };
  const around = aroundOf(name);
  return around === undefined ? renderBuilt(name, props) : renderBuiltWithin(around, name, props);
};

const partsDrawnByAComponent = components.flatMap(
  ([name, { drawnBy = {}, drawnWith = {}, partsMissingFromServerMarkup: late = [] }]) =>
    Object.entries<string | { readonly component: string; readonly part: string }>(drawnBy)
      .filter(([part]) => part in drawnWith || !late.includes(part))
      .map(([part, drawer]) => ({
        name,
        part,
        ...(typeof drawer === "string"
          ? { drawer, drawnPart: "root" }
          : { drawer: drawer.component, drawnPart: drawer.part }),
      })),
);
const rootsDrawnByAComponent = components.flatMap(([name, { wraps, carrier }]) =>
  wraps === undefined || carrier !== undefined ? [] : [{ name, part: "root", drawer: wraps }],
);

test.each([...partsDrawnByAComponent, ...rootsDrawnByAComponent])(
  "an attributes entry named like a prop of the component that draws the part is an attribute, on the $name part $part",
  ({ name, part }) => {
    const given = { "data-given": "v", c: false, p: "5", component: "b" };
    const html = renderedToDraw(name, part, { attributes: { [part]: given } });
    const drawn = elementsOf(html).filter((element) => valuesOf(element, "data-given").length > 0);
    expect(drawn).not.toEqual([]);
    for (const { attributes } of drawn) {
      expect(Object.fromEntries(attributes)).toMatchObject({ p: "5", component: "b" });
    }
  },
);

test.each(partsDrawnByAComponent)(
  "an attributes entry named like a style prop changes no style, on the $name part $part",
  ({ name, part }) => {
    const plain = renderedToDraw(name, part);
    const given = renderedToDraw(name, part, { attributes: { [part]: { p: "5" } } });
    expect(given).toContain(' p="5"');
    expect(given.replaceAll(' p="5"', "")).toBe(plain);
  },
);

test("an attributes entry named like a prop leaves the attributes that the props of the part give", () => {
  const html = renderBuilt("TableScrollContainer", {
    minWidth: 300,
    attributes: { root: { p: "5" } },
    scrollAreaProps: {
      attributes: { root: { "data-root": "v" }, viewport: { "data-viewport": "v" } },
    },
  });
  expect(Object.fromEntries(rootElementOf(html).attributes)).toMatchObject({
    p: "5",
    "data-root": "v",
  });
  expect(html).toContain('data-viewport="v"');
});

test("an attributes entry named like a prop is an attribute on a native Table.ScrollContainer", () => {
  const html = renderBuilt("TableScrollContainer", {
    minWidth: 300,
    type: "native",
    attributes: { root: { p: "5", "data-given": "v", class: "alone" } },
  });
  const written = Object.fromEntries(rootElementOf(html).attributes);
  expect(written).toMatchObject({ p: "5", "data-given": "v" });
  expect(written).not.toHaveProperty("attributes");
  expect(written.class).toContain(builtStableClass("TableScrollContainer", "root"));
});

const tableScroller = {
  name: "TableScrollContainer",
  part: "root",
  drawer: "ScrollArea",
  drawnPart: "root",
};

test.each([...partsDrawnByAComponent, tableScroller])(
  "the attributes the theme gives $drawer stay when it draws the $name part $part, with and without an entry named like a prop",
  ({ name, part, drawer, drawnPart }) => {
    const theme = {
      components: {
        [drawer]: { defaultProps: { attributes: { [drawnPart]: { "data-theme": "v" } } } },
      },
    };
    for (const attributes of [{}, { [part]: { p: "5" } }]) {
      const html = renderBuiltUnder(
        theme,
        name,
        { ...propsToDraw(name, part), attributes },
        aroundOf(name),
      );
      expect(html).toContain('data-theme="v"');
    }
  },
);

const wrappers = components.flatMap(([name, { wraps, carrier }]) =>
  wraps === undefined || carrier !== undefined ? [] : [{ name, drawer: wraps }],
);
const themeGiving = (drawer: string, root: object = { "data-theme": "v" }) => ({
  components: { [drawer]: { defaultProps: { attributes: { root } } } },
});

test.each(wrappers)(
  "the attributes the theme gives $drawer reach the $name that is drawn by it",
  ({ name, drawer }) => {
    const html = renderBuiltUnder(themeGiving(drawer), name, propsOf(name), undefined);
    expect(html).toContain('data-theme="v"');
  },
);

const givenBesideTheTheme = (name: string, drawer: string) =>
  renderBuiltUnder(
    themeGiving(drawer),
    name,
    { ...propsOf(name), attributes: { root: { "data-own": "v" } } },
    undefined,
  );

test.each(wrappers)(
  "attributes given to a $name are written beside a theme's for $drawer",
  ({ name, drawer }) => {
    expect(givenBesideTheTheme(name, drawer)).toContain('data-own="v"');
  },
);

test("the attributes of a Burger, a Card or a clear button leave those the theme gives what draws its root", () => {
  expect(givenBesideTheTheme("Burger", "UnstyledButton")).toContain('data-theme="v"');
  expect(givenBesideTheTheme("Card", "Paper")).toContain('data-theme="v"');
  expect(givenBesideTheTheme("InputClearButton", "CloseButton")).toContain('data-theme="v"');
  expect(givenBesideTheTheme("ComboboxClearButton", "CloseButton")).toContain('data-theme="v"');
});

test("the attributes of a TextInput, a Modal or a Link take the place of those the theme gives what draws it", () => {
  expect(givenBesideTheTheme("TextInput", "InputBase")).not.toContain("data-theme");
  expect(givenBesideTheTheme("Modal", "ModalRoot")).not.toContain("data-theme");
  expect(givenBesideTheTheme("Link", "Text")).not.toContain("data-theme");
});

test.each([
  ["close", "CloseButton"],
  ["overlay", "Overlay"],
])(
  "the data attributes a Modal gives its %s stay beside those the theme gives %s",
  (part, drawer) => {
    const given = { ...propsOf("Modal"), attributes: { [part]: { "data-own": "v" } } };
    const html = renderBuiltUnder(themeGiving(drawer), "Modal", given, undefined);
    const drawn = elementsOf(html).filter((element) => valuesOf(element, "data-own").length > 0);
    expect(drawn).toHaveLength(1);
    expect(drawn.flatMap((element) => valuesOf(element, "data-theme"))).toEqual(["v"]);
  },
);

test("a part drawn by a close button takes its type and its disabled mark from attributes, as a close button does", () => {
  const typed = renderBuilt("InputClearButton", {
    ...propsOf("InputClearButton"),
    attributes: { root: { type: "submit" } },
  });
  expect(valuesOf(rootElementOf(typed), "type")).toEqual(["submit"]);
  const marked = renderBuilt("Modal", {
    ...propsOf("Modal"),
    attributes: { close: { "data-disabled": true } },
  });
  expect(marked).toContain(
    renderBuilt("CloseButton", {
      attributes: { root: { "data-disabled": true } },
    }).match(/ data-disabled(="[^"]*")?/)?.[0],
  );
});

test("what a Combobox gives its search leaves the attributes the theme gives the Input that draws it", () => {
  const { carrierProps, props } = fixtures.ComboboxSearch;
  const html = renderBuiltUnder(themeGiving("Input"), "ComboboxSearch", props, {
    carrier: "Combobox",
    props: { ...carrierProps, attributes: { search: { "data-own": "v" } } },
  });
  expect(html).toContain('data-own="v"');
  expect(html).toContain('data-theme="v"');
});

test("an attribute given as nothing leaves the one the theme gives", () => {
  const given = { ...propsOf("Burger"), attributes: { root: { "data-theme": undefined } } };
  expect(renderBuiltUnder(themeGiving("UnstyledButton"), "Burger", given, undefined)).toContain(
    'data-theme="v"',
  );
});

test("an attribute given in another case takes the place of the one the theme gives", () => {
  const theme = themeGiving("UnstyledButton", { tabindex: 0 });
  const given = { ...propsOf("Burger"), attributes: { root: { tabIndex: -1 } } };
  const html = renderBuiltUnder(theme, "Burger", given, undefined);
  expect(html.match(/tabindex="[^"]*"/gi)?.map((each) => each.toLowerCase())).toEqual([
    'tabindex="-1"',
  ]);
});
