import { expect, test } from "vite-plus/test";
import { builtStableClass, renderBuilt, renderBuiltUnder } from "#/tests/built-library.ts";
import { components } from "#/tests/fixtures.ts";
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

const fixturesByName = new Map(components);

const propsToDraw = (name: string, part: string) => {
  const fixture = fixturesByName.get(name);
  const drawnWith: Readonly<Record<string, object>> = fixture?.drawnWith ?? {};
  return { ...fixture?.props, ...drawnWith[part] };
};

const partsDrawnByAComponent = components.flatMap(
  ([name, { drawnBy = {}, drawnWith = {}, partsMissingFromServerMarkup: late = [] }]) =>
    Object.entries<string>(drawnBy)
      .filter(([part]) => part in drawnWith || !late.includes(part))
      .map(([part, drawer]) => ({ name, part, drawer })),
);
const rootsDrawnByAComponent = components.flatMap(([name, { wraps, carrier }]) =>
  wraps === undefined || carrier !== undefined ? [] : [{ name, part: "root", drawer: wraps }],
);

test.each([...partsDrawnByAComponent, ...rootsDrawnByAComponent])(
  "an attributes entry named like a prop of the component that draws the part is an attribute, on the $name part $part",
  ({ name, part }) => {
    const given = { "data-given": "v", c: false, p: "5", component: "b" };
    const html = renderBuilt(name, { ...propsToDraw(name, part), attributes: { [part]: given } });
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
    const plain = renderBuilt(name, propsToDraw(name, part));
    const given = renderBuilt(name, {
      ...propsToDraw(name, part),
      attributes: { [part]: { p: "5" } },
    });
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

const tableScroller = { name: "TableScrollContainer", part: "root", drawer: "ScrollArea" };

test.each([...partsDrawnByAComponent, tableScroller])(
  "the attributes the theme gives $drawer stay when it draws the $name part $part, with and without an entry named like a prop",
  ({ name, part, drawer }) => {
    const theme = {
      components: { [drawer]: { defaultProps: { attributes: { root: { "data-theme": "v" } } } } },
    };
    for (const attributes of [{}, { [part]: { p: "5" } }]) {
      const html = renderBuiltUnder(
        theme,
        name,
        { ...propsToDraw(name, part), attributes },
        undefined,
      );
      expect(html).toContain('data-theme="v"');
    }
  },
);
