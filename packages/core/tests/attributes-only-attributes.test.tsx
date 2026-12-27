import { expect, test } from "vite-plus/test";
import { renderBuilt } from "#/tests/built-library.ts";
import { rootElementOf } from "#/tests/markup.ts";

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
