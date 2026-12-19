import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Accordion } = library;

const reads = {
  Accordion: [["root", theApps, byTestId("Accordion")]],
  AccordionChevron: [],
  AccordionControl: [["root", theToken, byTestId("Accordion.Control")]],
  AccordionItem: [["root", theApps, byTestId("Accordion.Item")]],
  AccordionPanel: [["root", theApps, byTestId("Accordion.Panel")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const accordionFontFamily: FontFamilySection = {
  markup: () => (
    <Accordion data-testid="Accordion">
      <Accordion.Item data-testid="Accordion.Item" value="first">
        <Accordion.Control data-testid="Accordion.Control">Shipping</Accordion.Control>
        <Accordion.Panel data-testid="Accordion.Panel">Panel</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Accordion",
      markup: (props) => (
        <Accordion {...props}>
          <Accordion.Item value="first">
            <Accordion.Control>Shipping</Accordion.Control>
          </Accordion.Item>
        </Accordion>
      ),
      parts: [["control", "[data-accordion-control]"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
