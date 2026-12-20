import { type JSX, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { library, renderBuilt } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { elementsOf, partElementOf, rootElementOf, type Element } from "#/tests/markup.ts";

type Where = [
  where: string,
  name: string,
  props: (given: Record<string, boolean>) => Record<string, unknown>,
  element: (html: string) => Element | undefined,
];

const places: Where[] = [
  [
    "a Button's root",
    "Button",
    (given) => ({ attributes: { root: given } }),
    (html) => rootElementOf(html),
  ],
  [
    "a Button's label part",
    "Button",
    (given) => ({ attributes: { label: given } }),
    (html) =>
      elementsOf(html).find(({ attributes }) =>
        attributes.some(
          ([name, value]) =>
            name === "class" && typeof value === "string" && value.includes("osechi-Button-label"),
        ),
      ),
  ],
  [
    "the root of a Box around a wrapped Center",
    "Box",
    (given) => ({ component: library.Center, attributes: { root: given } }),
    (html) => rootElementOf(html),
  ],
  ["a Button's root, as a prop", "Button", (given) => given, (html) => rootElementOf(html)],
  [
    "a TextInput's input, as a prop",
    "TextInput",
    (given) => given,
    (html) => partElementOf(html, "osechi-TextInput-input"),
  ],
  [
    "a tab's root bound to its slot, as a prop",
    "TabsTab",
    (given) => given,
    (html) => rootElementOf(html),
  ],
  [
    "the root of a Box around a wrapped Center, as a prop",
    "Box",
    (given) => ({ component: library.Center, ...given }),
    (html) => rootElementOf(html),
  ],
];

const values: [key: string, given: boolean, written: string | true | undefined][] = [
  ["aria-hidden", true, "true"],
  ["aria-hidden", false, "false"],
  ["aria-expanded", false, "false"],
  ["ARIA-HIDDEN", true, "true"],
  ["hidden", true, true],
  ["hidden", false, undefined],
];

test.each(places.flatMap((place) => values.map((value) => [...value, ...place] as const)))(
  "the server writes %s given %s as %s, under its lowercase name alone, on %s",
  (key, given, written, _, name, props, element) => {
    const html = render(name, props({ [key]: given }));
    const named = element(html)?.attributes.filter(
      ([attribute]) => attribute.toLowerCase() === key.toLowerCase(),
    );

    expect(named).toEqual(written === undefined ? [] : [[key.toLowerCase(), written]]);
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

    render("Box", { component: Custom, [key]: given });

    expect(received).toEqual([given]);
  },
);

test.each([
  ["aria-disabled", true],
  ["aria-busy", false],
] as const)(
  "a function given as a Button's component receives its own %s given %s as a prop unchanged",
  (key, given) => {
    const received: unknown[] = [];
    function Custom(props: JSX.HTMLAttributes<HTMLElement>) {
      received.push(Reflect.get(props, key));
      return <section {...props} />;
    }

    renderBuilt("Button", { component: Custom, [key]: given, children: "Go" });

    expect(received).toEqual([given]);
  },
);

test("a function given as a Button's component keeps aria-disabled when ARIA-DISABLED is also given", () => {
  const received: unknown[] = [];
  function Custom(props: JSX.HTMLAttributes<HTMLElement>) {
    received.push(Reflect.get(props, "aria-disabled"));
    return <section {...props} />;
  }

  renderBuilt("Button", {
    component: Custom,
    "aria-disabled": true,
    "ARIA-DISABLED": false,
    children: "Go",
  });

  expect(received).toEqual([true]);
});

test("a renderRoot that renders only its children renders them on the server while an aria prop waits", () => {
  const Box = library.Box;
  const html = renderToString(() => {
    const label = createMemo(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return "Label";
    });
    return (
      <Loading fallback="Waiting">
        <Box
          aria-label={label()}
          renderRoot={(root) => <section>{root.children as JSX.Element}</section>}
        >
          Hello
        </Box>
      </Loading>
    );
  });

  expect(html).toContain("<section>Hello</section>");
  expect(html).not.toContain("Waiting");
});
