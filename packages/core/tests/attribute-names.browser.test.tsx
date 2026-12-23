import { createComponent, render } from "@solidjs/web";
import type { Component } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const untyped = (component: unknown) => component as Component<Record<string, unknown>>;

const notAttributeNames = { "": 0, "a b": 1, "a=b": 2, "a>b": 3, "data-a b": 4 };

type Case = [
  path: string,
  component: Component<Record<string, unknown>>,
  props: Record<string, unknown>,
  selector: string,
];

const cases: Case[] = [
  [
    "a mod key",
    untyped(library.Box),
    { mod: [Object.keys(notAttributeNames), { kept: "y" }] },
    "div",
  ],
  [
    "a key of the root's attributes",
    untyped(library.Box),
    { attributes: { root: { ...notAttributeNames, "data-kept": "y" } } },
    "div",
  ],
  [
    "a key of the root's attributes around a wrapped component",
    untyped(library.Box),
    { component: library.Center, attributes: { root: { ...notAttributeNames, "data-kept": "y" } } },
    "div",
  ],
  [
    "a key of another part's attributes",
    untyped(library.Modal),
    {
      withinPortal: false,
      label: "Dialog",
      opened: true,
      attributes: { close: { ...notAttributeNames, "data-kept": "y" } },
    },
    "button",
  ],
  ["the name of a prop", untyped(library.Box), { ...notAttributeNames, "data-kept": "y" }, "div"],
  [
    "a key of a Grid's attributes for col",
    untyped(library.Grid),
    {
      classes: () => ({ col: "from-function" }),
      attributes: { col: { ...notAttributeNames, "data-kept": "y" } },
      get children() {
        return createComponent(library.GridCol, {});
      },
    },
    ".from-function",
  ],
];

test.each(cases)(
  "%s that is not an attribute name writes nothing, and the others are written",
  (_, component, props, selector) => {
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(() => createComponent(component, props), host);
      try {
        expect(host.querySelector(selector)?.getAttribute("data-kept")).toBe("y");
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);
