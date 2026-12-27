import { join } from "node:path";
import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as PartProps from "#/src/part-props.ts";
import type * as PartSources from "#/src/part-sources.ts";
import { dist, library } from "#/tests/built-library.ts";

const { stylesApiPropKeys } = (await import(join(dist, "part-props.js"))) as typeof PartProps;
const { compiledClass } = (await import(join(dist, "part-sources.js"))) as typeof PartSources;

const given = {
  classes: { root: "mine" },
  styles: { root: { color: "red" } },
  vars: () => ({ root: { "--mine": "1px" } }),
  unstyled: true,
  attributes: { root: { "data-mine": "yes" } },
  mod: { mine: true },
  variant: "filled",
  size: "md",
};

test("Box hands classes, styles, unstyled and attributes on to the component it is given, writes mod, variant and size as data attributes, and hands on none of these and no vars", () => {
  let received: Record<string, unknown> = {};
  const Probe = (props: object) => {
    received = Object.fromEntries(Object.entries(props));
    return undefined;
  };
  renderToString(() => createComponent(library.Box, Object({ ...given, component: Probe })));

  expect(stylesApiPropKeys.toSorted()).toEqual(Object.keys(given).toSorted());
  expect(
    Object.keys(received)
      .filter((name) => Object.hasOwn(given, name))
      .toSorted(),
  ).toEqual(["attributes", "classes", "styles", "unstyled"]);
  expect(received).toMatchObject({
    classes: { root: "mine" },
    styles: { root: { color: "red", "--mine": "1px" } },
    unstyled: true,
    attributes: given.attributes,
    "data-mine": expect.anything(),
    "data-variant": "filled",
    "data-size": "md",
  });
});

test("compiledClass joins the classes of a compiled style, and leaves out the compiler's mark, as true or as a source position, and a property that is unset", () => {
  expect(compiledClass({ $$css: true, color: "red", width: null, height: "tall" })).toBe(
    "red tall",
  );
  expect(compiledClass({ $$css: "Button.tsx:4", color: "red" })).toBe("red");
  expect(compiledClass({ $$css: true })).toBe("");
});
