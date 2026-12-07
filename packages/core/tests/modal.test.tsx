import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixtures.ts";
import { rootElementOf, valuesOf } from "#/tests/markup.ts";

test.each([false, true])(
  "the server renders a Modal with opened %s and an open attribute among its root's attributes without open",
  (opened) => {
    const root = rootElementOf(render("Modal", { opened, attributes: { root: { open: true } } }));

    expect(valuesOf(root, "open")).toEqual([]);
  },
);
