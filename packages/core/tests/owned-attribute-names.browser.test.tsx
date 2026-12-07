import { createComponent, render } from "@solidjs/web";
import type { Component } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const untyped = (component: unknown) => component as Component<Record<string, unknown>>;

type Case = [
  name: string,
  owned: string,
  given: string,
  component: Component<Record<string, unknown>>,
  props: Record<string, unknown>,
  selector: string,
  own: (host: HTMLElement) => string | null | undefined,
];

const cases: Case[] = [
  [
    "Modal",
    "aria-labelledby",
    "ARIA-LABELLEDBY",
    untyped(library.Modal),
    { label: "Dialog", opened: false },
    "dialog",
    (host) => host.querySelector("h2")?.id,
  ],
  [
    "Modal",
    "closedby",
    "Closedby",
    untyped(library.Modal),
    { label: "Dialog", opened: false },
    "dialog",
    () => "any",
  ],
  ["TextInput", "type", "TYPE", untyped(library.TextInput), {}, "input", () => "text"],
];

const ways: [string, (given: string) => Record<string, unknown>][] = [
  ["among its root's attributes", (given) => ({ attributes: { root: { [given]: "elsewhere" } } })],
  ["as a prop", (given) => ({ [given]: "elsewhere" })],
];

test.each(ways.flatMap(([way, given]) => cases.map((entry) => [way, ...entry, given] as const)))(
  "the attribute a component gives its root stays over a key %s that differs from it only in case: %s %s",
  (_, __, owned, key, component, props, selector, own, given) => {
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(() => createComponent(component, { ...props, ...given(key) }), host);
      try {
        expect(own(host)).toBeTruthy();
        expect(host.querySelector(selector)?.getAttribute(owned)).toBe(own(host));
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);
