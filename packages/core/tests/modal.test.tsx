import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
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

test("the Close button takes closeButtonProps under the attributes of its part, and writes no key that is not an attribute name", () => {
  const html = render("Modal", {
    opened: true,
    closeButtonProps: {
      "": 0,
      "a b": 1,
      "aria-label": "Dismiss",
      "data-kept": "own",
      "data-own": "y",
      "data-object": { nested: true } as never,
      "data-bare": Object.create(null) as never,
    },
    attributes: { close: { "data-kept": "part", "data-listed": ["a"] as never } },
  });
  const close = elementsOf(html).find((element) => element.tag === "button");
  const written = Object.fromEntries(close?.attributes ?? []);

  expect(written).toMatchObject({
    "aria-label": "Dismiss",
    "data-kept": "part",
    "data-own": "y",
  });
  expect(Object.keys(written)).not.toContain("");
  expect(Object.keys(written)).not.toContain("a b");
  expect(Object.keys(written)).not.toContain("data-object");
  expect(Object.keys(written)).not.toContain("data-bare");
  expect(Object.keys(written)).not.toContain("data-listed");
});
