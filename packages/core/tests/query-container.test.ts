import { expect, test } from "vite-plus/test";
import {
  containerKeysOf,
  createQueryContainer,
  type QueriedWidths,
} from "#/src/query-container.ts";
import { isQueryWidth } from "#/src/query-width.ts";
import { containerVariableClass } from "#/src/style-prop-table.ts";
import type { Variables } from "#/src/variables.ts";

type Widths = QueriedWidths["widths"];

const inContainer = (widths: Widths) => (): QueriedWidths => ({ query: "container", widths });

const reader = (name: string, slot: number, scope = "a") =>
  containerVariableClass(name, scope, slot);

const registered = (className: string) => `@property --${className}{syntax:"*";inherits:false}`;

const read = (name: string, slot: number) =>
  `.${reader(name, slot)}{--${name}:var(--${reader(name, slot)})}`;

test.each([
  ["40em", true],
  ["2.5rem", true],
  [".05px", true],
  ["0px", true],
  ["1.0001px", true],
  ["1.00001px", false],
  ["40", false],
  ["040px", false],
  ["-1px", false],
  ["40em ", false],
  ["40vw", false],
])("%j is a width of a query: %j", (written, isWidth) => {
  expect(isQueryWidth(written)).toBe(isWidth);
});

test("the keys of a value for container queries are its breakpoints, in rem, and its container widths", () => {
  expect(containerKeysOf({ base: 1, sm: 2, "20px": 3, wide: 4 }, {})).toEqual([
    ["sm", "48rem"],
    ["20px", "20px"],
  ]);
  expect([undefined, null, "sm"].map((value) => containerKeysOf(value, {}))).toEqual([[], [], []]);
});

test("the widths are written short and go from the narrowest, whatever their unit, and one that is no width is left out", () => {
  const given: Widths = [
    ["c", "2em"],
    ["a", "10.50px"],
    ["d", "3rem"],
    ["none", "wide"],
    ["b", "20px"],
  ];
  expect(createQueryContainer("a:b", inContainer(given)).queries()).toEqual({
    query: "container",
    scope: "a_b",
    widths: [
      ["a", "10.5px"],
      ["b", "20px"],
      ["c", "2em"],
      ["d", "3rem"],
    ],
  });
});

const twoWidths: Widths = [
  ["a", "10px"],
  ["b", "20px"],
];

test("the rules register each used variable once, by its width and then its name, and read those of a width in its query", () => {
  const container = createQueryContainer("a", inContainer(twoWidths));
  container.report(() => [
    ["p", 1],
    ["m", 1],
    ["w", 0],
    ["p", 1],
  ]);
  expect(container.rules()).toBe(
    [
      registered(reader("w", 0)),
      registered(reader("m", 1)),
      registered(reader("p", 1)),
      `@container (min-width: 10px){${read("w", 0)}}`,
      `@container (min-width: 20px){${read("m", 1)}${read("p", 1)}}`,
    ].join(""),
  );
});

test("a width that no variable uses has no query", () => {
  const container = createQueryContainer("a", inContainer(twoWidths));
  container.report(() => [["p", 1]]);
  expect(container.rules()).toBe(
    `${registered(reader("p", 1))}@container (min-width: 20px){${read("p", 1)}}`,
  );
});

test("a container writes no rule while no variable is used or no width is given", () => {
  expect(createQueryContainer("a", inContainer(twoWidths)).rules()).toBeUndefined();
  const without = createQueryContainer("a", () => undefined);
  without.report(() => [["p", 0]]);
  expect(without.queries()).toBeUndefined();
  expect(without.rules()).toBeUndefined();
});

test("each responsive variable of the descendants is read at every width", () => {
  const descendants = {
    rows: { span: { responsive: true }, look: { responsive: false } },
  } as unknown as Variables;
  expect(createQueryContainer("a", inContainer(twoWidths), descendants).rules()).toBe(
    [
      registered(reader("span", 0)),
      registered(reader("span", 1)),
      `@container (min-width: 10px){${read("span", 0)}}`,
      `@container (min-width: 20px){${read("span", 1)}}`,
    ].join(""),
  );
});
