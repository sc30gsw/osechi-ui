import { createComponent, type JSX, render } from "@solidjs/web";
import type { Component } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const untyped = (component: unknown) => component as Component<Record<string, unknown>>;

const Tabs = untyped(library.Tabs);
const TabsList = untyped(library.Tabs.List);
const TabsTab = untyped(library.Tabs.Tab);

function Tab(props: Record<string, unknown>) {
  return (
    <Tabs defaultValue="one">
      <TabsList aria-label="Tabs">
        <TabsTab value="one" {...props}>
          One
        </TabsTab>
      </TabsList>
    </Tabs>
  );
}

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
  [
    "a Disclosure's root, as a prop",
    untyped(library.Disclosure),
    (given) => ({ label: "Label", ...given }),
    "details",
  ],
  ["a TextInput's root, as a prop", untyped(library.TextInput), (given) => given, "input"],
  ["a tab's root bound to its slot, as a prop", Tab, (given) => given, '[role="tab"]'],
  [
    "the root of a Box around a wrapped Center, as a prop",
    untyped(library.Box),
    (given) => ({ component: library.Center, ...given }),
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

const passedThrough: [key: string, given: boolean][] = [
  ["aria-expanded", false],
  ["aria-expanded", true],
  ["aria-hidden", true],
];

test.each(passedThrough)(
  "a function given as a Box's component receives %s given %s as a prop unchanged",
  (key, given) => {
    const received: unknown[] = [];
    function Custom(props: JSX.HTMLAttributes<HTMLElement>) {
      received.push(Reflect.get(props, key));
      return <section {...props} />;
    }
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(
        () => createComponent(untyped(library.Box), { component: Custom, [key]: given }),
        host,
      );
      try {
        expect(received).toEqual([given]);
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);
