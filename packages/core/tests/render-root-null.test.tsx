import { expect, test } from "vite-plus/test";
import { library, renderBuilt } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { fixtures } from "#/tests/fixtures.ts";
import { classesOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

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

test("a Box given renderRoot={null} and Button as component renders the Button with the root's class and attributes", () => {
  const button = rootElementOf(
    renderBuilt("Box", {
      renderRoot: null,
      component: library.Button,
      children: "Go",
      classes: { root: "consumer-root" },
      attributes: { root: { title: "given" } },
    }),
  );

  expect(button.tag).toBe("button");
  expect(classesOf(button)).toContain("consumer-root");
  expect(valuesOf(button, "title")).toEqual(["given"]);
});
