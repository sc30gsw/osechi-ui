import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixtures.ts";
import { elementsOf } from "#/tests/markup.ts";

test("the server writes no key of a Modal part's attributes that is not an attribute name, as the browser does not", () => {
  const html = render("Modal", {
    opened: true,
    attributes: { close: { "": 0, "a b": 1, "a=b": 2, "data-kept": "y" } },
  });
  const close = elementsOf(html).find((element) => element.tag === "button");

  expect(close?.attributes.map(([name]) => name).sort()).toEqual([
    "aria-label",
    "class",
    "data-kept",
    "data-slot",
    "type",
  ]);
});
