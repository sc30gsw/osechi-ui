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
    "_hk",
    "aria-label",
    "class",
    "data-kept",
    "data-size",
    "data-slot",
    "data-variant",
    "type",
  ]);
});

test("the Close button takes closeButtonProps as the props of a CloseButton, over the attributes of its part, and writes no key that is not an attribute name", () => {
  const html = render("Modal", {
    opened: true,
    closeButtonProps: {
      "": 0,
      "a b": 1,
      "aria-label": "Dismiss",
      "data-kept": "own",
      "data-own": "y",
      size: "lg",
      variant: "transparent",
    } as never,
    attributes: { close: { "data-kept": "part", "data-part": "z" } },
  });
  const close = elementsOf(html).find((element) => element.tag === "button");
  const written = Object.fromEntries(close?.attributes ?? []);

  expect(written).toMatchObject({
    "aria-label": "Dismiss",
    "data-kept": "own",
    "data-own": "y",
    "data-part": "z",
    "data-size": "lg",
    "data-variant": "transparent",
  });
  expect(Object.keys(written)).not.toContain("");
  expect(Object.keys(written)).not.toContain("a b");
});
