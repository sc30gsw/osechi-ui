import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Accordion } = library;

export const accordionTouch: TouchCases = Object.fromEntries(
  (["default", "contained", "filled", "separated"] as const).map((variant) => [
    `${variant} Accordion.Control that is closed`,
    {
      view: () => (
        <Accordion variant={variant}>
          <Accordion.Item value="one">
            <Accordion.Control>One</Accordion.Control>
            <Accordion.Panel>Panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      ),
    },
  ]),
);
