import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";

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
