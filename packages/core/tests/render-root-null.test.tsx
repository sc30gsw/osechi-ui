import { expect, test } from "vite-plus/test";
import { library, renderBuilt } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { fixtures } from "#/tests/fixtures.ts";
import { elementsOf, rootElementOf } from "#/tests/markup.ts";

const polymorphic = Object.entries(fixtures).flatMap(([name, fixture]) =>
  fixture.polymorphic ? [name] : [],
);

const root = (html: string) => {
  const { tag, attributes } = rootElementOf(html);
  return { tag, ...Object.fromEntries(attributes.filter(([name]) => name !== "_hk")) };
};

test.each(polymorphic)(
  "%s given renderRoot={null} renders the root it renders without renderRoot",
  (name) => {
    expect(root(render(name, { renderRoot: null }))).toEqual(root(render(name)));
  },
);

test("a Box given renderRoot={null} and Button as component passes classes to Button", () => {
  const html = renderBuilt("Box", {
    renderRoot: null,
    component: library.Button,
    children: "Go",
    classes: { label: "consumer-label" },
  });
  expect(
    elementsOf(html).some(({ attributes }) =>
      attributes.some(
        ([name, value]) => name === "class" && String(value).includes("consumer-label"),
      ),
    ),
  ).toBe(true);
});
