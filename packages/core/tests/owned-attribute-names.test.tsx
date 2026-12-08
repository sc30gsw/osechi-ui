import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixtures.ts";
import { type Element, rootElementOf } from "#/tests/markup.ts";

type Case = [name: string, owned: string, given: string, value: string];

const cases: Case[] = [
  ["Modal", "aria-labelledby", "ARIA-LABELLEDBY", "elsewhere"],
  ["Modal", "closedby", "Closedby", "none"],
  ["TextInput", "type", "TYPE", "password"],
  ["TabsTab", "id", "ID", "elsewhere"],
];

const written = (root: Element, owned: string) =>
  root.attributes.filter(([name]) => name.toLowerCase() === owned);

const ways: [string, (given: string, value: string) => Record<string, unknown>][] = [
  ["among its root's attributes", (given, value) => ({ attributes: { root: { [given]: value } } })],
  ["as a prop", (given, value) => ({ [given]: value })],
];

test.each(ways.flatMap(([way, props]) => cases.map((entry) => [way, ...entry, props] as const)))(
  "the server writes the attribute a component gives its root, not a key %s that differs from it only in case: %s %s",
  (_, name, owned, given, value, props) => {
    const own = written(rootElementOf(render(name)), owned);
    const root = rootElementOf(render(name, props(given, value)));

    expect(own).toHaveLength(1);
    expect(written(root, owned)).toEqual(own);
  },
);

test.each(cases)(
  "the server keeps the attribute a component gives its root over the same key among its root's attributes: %s %s",
  (name, owned, _, value) => {
    const own = written(rootElementOf(render(name)), owned);
    const root = rootElementOf(render(name, { attributes: { root: { [owned]: value } } }));

    expect(written(root, owned)).toEqual(own);
  },
);

test.each(cases)(
  "the server writes the same key given as a prop over the attribute a component gives its root: %s %s",
  (name, owned, _, value) => {
    const root = rootElementOf(render(name, { [owned]: value }));

    expect(written(root, owned)).toEqual([[owned, value]]);
  },
);
