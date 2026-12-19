import { createComponent, type JSX, renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import type { Component } from "solid-js";
import { expect, test } from "vite-plus/test";
import { Button as Library } from "#/dist/index.js";
import { casesDrawn, plainCases, type Placement } from "#/tests/button-cases.ts";
import { type ButtonCase, expectedRoot, judgedAttributes } from "#/tests/button-oracle.ts";
import { rootElementOf, valuesOf } from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const Button = Library as Component<Record<string, unknown>>;

function Custom(props: JSX.HTMLAttributes<HTMLElement>) {
  return <section {...props} />;
}

function Anchor(root: Record<string, unknown>) {
  return <a {...root} />;
}

function Native(root: Record<string, unknown>) {
  return <button {...root} />;
}

const renderRoots = { a: Anchor, button: Native };

function rendered(given: ButtonCase, placement: Placement): string {
  const props: Record<string, unknown> = {
    ...(placement === "props" ? given.attributes : { attributes: { root: given.attributes } }),
    disabled: given.disabled,
    loading: given.loading,
    component: given.component === "custom" ? Custom : given.component,
    ...(given.renderRoot === undefined ? {} : { renderRoot: renderRoots[given.renderRoot] }),
    children: "Action",
  };
  return renderToString(() => createComponent(Button, props));
}

test(
  "for generated props, the markup the server renders for the root has the tag and the attributes the oracle gives for them",
  { tags: ["rule:button-root-matches-oracle"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(casesDrawn, ({ given, placement }) => {
        const expected = expectedRoot(given);
        const root = rootElementOf(rendered(given, placement));
        const judged = Object.fromEntries(
          root.attributes
            .filter(([name]) => judgedAttributes.some((judge) => judge === name))
            .map(([name, value]) => [name, value === true ? "" : value]),
        );

        expect(root.tag).toBe(expected.tag);
        expect(judged).toEqual(expected.attributes);
      }),
      { numRuns: 300, examples: plainCases },
    );
  },
);

test("a native Button given a type of undefined renders type=button, as one given none does", () => {
  const root = rootElementOf(
    renderToString(() => createComponent(Button, { type: undefined, children: "Action" })),
  );

  expect(valuesOf(root, "type")).toEqual(["button"]);
});

test("a Button whose component is a function gives it none of the root's attributes but the data attributes, and its own state", () => {
  const seen: Record<string, unknown>[] = [];
  const Probe = (props: Record<string, unknown>) => {
    seen.push({ ...props });
    return <section />;
  };
  renderToString(() =>
    createComponent(Button, {
      component: Probe,
      attributes: {
        root: { type: "submit", disabled: true, "aria-busy": false, "data-x": "y", title: "t" },
      },
    }),
  );

  const [given] = seen;
  expect(given).toMatchObject({ "data-x": "y" });
  for (const name of ["type", "disabled", "aria-busy", "title"]) {
    expect(given?.[name], name).toBeUndefined();
  }
});
