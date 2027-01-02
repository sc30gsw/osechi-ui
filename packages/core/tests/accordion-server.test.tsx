import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";
import { elementCarrying, valuesOf } from "#/tests/markup.ts";

const { Accordion, createAccordion } = library;

test("the server draws the items a controller holds open", () => {
  const html = renderToString(() => {
    const controller = createAccordion({ defaultValue: "b" });
    return (
      <Accordion controller={controller}>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>B</Accordion.Control>
        </Accordion.Item>
      </Accordion>
    );
  });
  expect([...html.matchAll(/aria-expanded="(\w+)"/g)].map(([, open]) => open)).toEqual([
    "false",
    "true",
  ]);
});

test("a copy of a controller is refused with what to give instead", () => {
  expect(() =>
    renderToString(() => {
      const controller = { ...createAccordion() };
      return <Accordion controller={controller} />;
    }),
  ).toThrow("Give Accordion the controller that createAccordion returned, not a copy of it.");
});

test.each([2, 3, 4, 5, 6] as const)(
  "the h%i that order gives an Accordion holds the container class and the class an app gives that part",
  (order) => {
    const html = renderToString(() => (
      <Accordion order={order}>
        <Accordion.Item value="a">
          <Accordion.Control classes={{ container: "own-heading" }}>A</Accordion.Control>
        </Accordion.Item>
      </Accordion>
    ));
    expect(elementCarrying(html, "own-heading").tag).toBe(`h${order}`);
    expect(elementCarrying(html, "osechi-AccordionControl-container").tag).toBe(`h${order}`);
  },
);

test.each([
  ["undefined", () => undefined, true],
  ["null", () => null, false],
])(
  "a chevron function that returns %s: undefined draws the default chevron, null draws none",
  (_returned, chevron, drawsTheDefault) => {
    const html = renderToString(() => (
      <Accordion chevron={chevron}>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
        </Accordion.Item>
      </Accordion>
    ));
    expect(html.includes("<svg")).toBe(drawsTheDefault);
  },
);

test("the chevron of an open item is marked as turned with an empty attribute", () => {
  const html = renderToString(() => (
    <Accordion defaultValue="a">
      <Accordion.Item value="a">
        <Accordion.Control>A</Accordion.Control>
      </Accordion.Item>
    </Accordion>
  ));
  expect(valuesOf(elementCarrying(html, "osechi-AccordionControl-chevron"), "data-rotate")).toEqual(
    [true],
  );
});
