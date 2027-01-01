import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
import { type Element, partElementOf, rootElementOf } from "#/tests/markup.ts";

type Case = [name: string, owned: string, given: string, value: string, part: string];

const cases: Case[] = [
  ["TextInput", "type", "TYPE", "password", "input"],
  ["TabsTab", "id", "ID", "elsewhere", "root"],
];

const holder = (html: string, name: string, part: string) =>
  part === "root" ? rootElementOf(html) : partElementOf(html, `osechi-${name}-${part}`);

const written = (root: Element, owned: string) =>
  root.attributes.filter(([name]) => name.toLowerCase() === owned);

const ways: [string, (given: string, value: string, part: string) => Record<string, unknown>][] = [
  [
    "among its attributes",
    (given, value, part) => ({ attributes: { [part]: { [given]: value } } }),
  ],
  ["as a prop", (given, value) => ({ [given]: value })],
];

test.each(ways.flatMap(([way, props]) => cases.map((entry) => [way, ...entry, props] as const)))(
  "the server writes the attribute a component gives its root, not a key %s that differs from it only in case: %s %s",
  (_, name, owned, given, value, part, props) => {
    const own = written(holder(render(name), name, part), owned);
    const root = holder(render(name, props(given, value, part)), name, part);

    expect(own).toHaveLength(1);
    expect(written(root, owned)).toEqual(own);
  },
);

test.each(cases)(
  "the server keeps the attribute a component gives its root over the same key among its root's attributes: %s %s",
  (name, owned, _, value, part) => {
    const own = written(holder(render(name), name, part), owned);
    const root = holder(render(name, { attributes: { [part]: { [owned]: value } } }), name, part);

    expect(written(root, owned)).toEqual(own);
  },
);

test.each(cases)(
  "the server writes the same key given as a prop over the attribute a component gives its root: %s %s",
  (name, owned, _, value, part) => {
    const root = holder(render(name, { [owned]: value }), name, part);

    expect(written(root, owned)).toEqual([[owned, value]]);
  },
);

const givenInAnyCase: [
  name: string,
  props: Record<string, unknown>,
  key: string,
  value?: string,
][] = [
  ["Loader", { "ARIA-LABEL": "Saving" }, "aria-label", "Saving"],
  ["Loader", { "ARIA-HIDDEN": "true" }, "role"],
  ["Loader", { "ARIA-LABELLEDBY": "title" }, "aria-label"],
  ["InputError", { "ARIA-LIVE": "assertive" }, "aria-live", "assertive"],
  ["Button", { loading: false, "ARIA-DISABLED": "true" }, "aria-disabled", "true"],
  [
    "Button",
    { loading: false, attributes: { root: { "ARIA-DISABLED": "true" } } },
    "aria-disabled",
    "true",
  ],
  ["Button", { loading: true, "ARIA-DISABLED": "false" }, "aria-disabled", "true"],
];

test.each(givenInAnyCase)(
  "the server reads an aria key given in any case as its lowercase name on a %s given %j: %s is %s",
  (name, props, key, value) => {
    const root = rootElementOf(render(name, props));

    expect(written(root, key)).toEqual(value === undefined ? [] : [[key, value]]);
  },
);

test("a component a loading Button draws its root with is given aria-disabled once, and not under the consumer's own case", () => {
  const given: string[][] = [];
  const Root = (props: object) => {
    given.push(Object.keys(props).filter((key) => key.toLowerCase() === "aria-disabled"));
    return null;
  };
  render("Button", { component: Root, loading: true, "ARIA-DISABLED": "false" });

  expect(given).toEqual([["aria-disabled"]]);
});
