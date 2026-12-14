import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
import { elementsOf, rootElementOf } from "#/tests/markup.ts";

test.each(
  [false, true].flatMap((opened) =>
    ["open", "OPEN", "Open"].map((key): [boolean, string] => [opened, key]),
  ),
)(
  "the server renders a Modal with opened %s and an %s attribute among its root's attributes without open",
  (opened, key) => {
    const root = rootElementOf(render("Modal", { opened, attributes: { root: { [key]: true } } }));

    expect(root.attributes.filter(([name]) => name.toLowerCase() === "open")).toEqual([]);
  },
);

test("the server writes no key of a Modal part's attributes that is not an attribute name, as the browser does not", () => {
  const html = render("Modal", {
    attributes: { close: { "": 0, "a b": 1, "a=b": 2, "data-kept": "y" } },
  });
  const close = elementsOf(html).find((element) => element.tag === "button");

  expect(close?.attributes.map(([name]) => name).sort()).toEqual([
    "aria-label",
    "class",
    "data-kept",
    "type",
  ]);
});
