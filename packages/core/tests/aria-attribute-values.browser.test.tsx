import { createComponent, render } from "@solidjs/web";
import type { Component } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const untyped = (component: unknown) => component as Component<Record<string, unknown>>;

type Where = [
  where: string,
  component: Component<Record<string, unknown>>,
  props: (given: Record<string, boolean>) => Record<string, unknown>,
  selector: string,
];

const places: Where[] = [
  [
    "a Disclosure's root",
    untyped(library.Disclosure),
    (given) => ({ label: "Label", attributes: { root: given } }),
    "details",
  ],
  [
    "a Disclosure's content part",
    untyped(library.Disclosure),
    (given) => ({ label: "Label", attributes: { content: given } }),
    "details > div",
  ],
  [
    "the root of a Box around a wrapped Center",
    untyped(library.Box),
    (given) => ({ component: library.Center, attributes: { root: given } }),
    "div",
  ],
];

const values: [key: string, given: boolean, written: string | null][] = [
  ["aria-hidden", true, "true"],
  ["aria-hidden", false, "false"],
  ["aria-expanded", false, "false"],
  ["ARIA-HIDDEN", true, "true"],
  ["hidden", true, ""],
  ["hidden", false, null],
];

test.each(places.flatMap((place) => values.map((value) => [...value, ...place] as const)))(
  "%s given %s is written as %s on %s",
  (key, given, written, _, component, props, selector) => {
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(() => createComponent(component, props({ [key]: given })), host);
      try {
        expect(host.querySelector(selector)?.getAttribute(key)).toBe(written);
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);
