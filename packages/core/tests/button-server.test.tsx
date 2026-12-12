import { createComponent, type JSX, renderToString } from "@solidjs/web";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { Button } from "#/dist/index.js";
import { casesDrawn, plainCases, type Placement } from "#/tests/button-cases.ts";
import { type ButtonCase, expectedRoot, judgedAttributes } from "#/tests/button-oracle.ts";
import { rootElementOf } from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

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
  return renderToString(() => createComponent(Button as never, props as never));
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
      { numRuns: 300 },
    );
    for (const [{ given, placement }] of plainCases) {
      expect(rootElementOf(rendered(given, placement)).tag).toBe(expectedRoot(given).tag);
    }
  },
);
