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
  ["TextInput", "type", "TYPE", untyped(library.TextInput), {}, "input", () => "text"],
];

const ways: [string, (given: string, name: string) => Record<string, unknown>][] = [
  [
    "among the attributes of the part that holds them",
    (given, name) => ({
      attributes: { [name === "TextInput" ? "input" : "root"]: { [given]: "elsewhere" } },
    }),
  ],
  ["as a prop", (given) => ({ [given]: "elsewhere" })],
];

test.each(ways.flatMap(([way, given]) => cases.map((entry) => [way, ...entry, given] as const)))(
  "the attribute a component gives its root stays over a key %s that differs from it only in case: %s %s",
  (_, name, owned, key, component, props, selector, own, given) => {
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(
        () => createComponent(component, { ...props, ...given(key, name) }),
        host,
      );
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

const givenInAnyCase: [
  name: string,
  component: Component<Record<string, unknown>>,
  props: Record<string, unknown>,
  key: string,
  value: string | null,
][] = [
  ["Loader", untyped(library.Loader), { "ARIA-LABEL": "Saving" }, "aria-label", "Saving"],
  ["Loader", untyped(library.Loader), { "ARIA-HIDDEN": "true" }, "role", null],
  ["Loader", untyped(library.Loader), { "ARIA-LABELLEDBY": "title" }, "aria-label", null],
  [
    "InputError",
    untyped(library.InputError),
    { "ARIA-LIVE": "assertive" },
    "aria-live",
    "assertive",
  ],
  ["Button", untyped(library.Button), { "ARIA-DISABLED": "true" }, "aria-disabled", "true"],
  [
    "Button",
    untyped(library.Button),
    { attributes: { root: { "ARIA-DISABLED": "true" } } },
    "aria-disabled",
    "true",
  ],
  [
    "Button",
    untyped(library.Button),
    { loading: true, "ARIA-DISABLED": "false" },
    "aria-disabled",
    "true",
  ],
];

test.each(givenInAnyCase)(
  "an aria key given in any case is read as its lowercase name on a %s",
  (_, component, props, key, value) => {
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(() => createComponent(component, props), host);
      try {
        expect(host.firstElementChild?.getAttribute(key)).toBe(value);
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);
