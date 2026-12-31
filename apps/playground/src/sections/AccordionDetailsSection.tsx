import { Accordion } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";
import {
  accordionDetails,
  accordionDetailsNames,
  accordionDetailsSectionId,
} from "#/src/sections/accordion-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function AccordionDetailsSection() {
  const { has, flip } = createToggles<(typeof accordionDetails)[number]>([]);
  return (
    <section id={accordionDetailsSectionId} aria-label="Accordion details">
      <h2>Accordion details</h2>
      <Accordion
        defaultValue="delivery"
        variant="separated"
        chevronIconSize={has("Enlarge the chevrons") ? 28 : 16}
        chevronSize={has("Give the chevrons more room") ? 48 : undefined}
        disableChevronRotation={has("Hold the chevrons still")}
        radius={has("Square the corners") ? 0 : "xl"}
        keepMountedMode={
          has("Hide the kept panels with display none") ? "display-none" : "activity"
        }
      >
        <Accordion.Item value="delivery">
          <Accordion.Control
            icon={
              <span role="img" aria-label={accordionDetailsNames.icon}>
                ◷
              </span>
            }
          >
            {accordionDetailsNames.delivery}
          </Accordion.Control>
          <Accordion.Panel>The box comes on the last day of the year.</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="returns">
          <Accordion.Control chevron={<Accordion.Chevron size={32} />}>
            {accordionDetailsNames.returns}
          </Accordion.Control>
          <Accordion.Panel keepMounted={false}>
            This text is on the page only while it is open.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="gifts">
          <Accordion.Control>{accordionDetailsNames.gifts}</Accordion.Control>
          <Accordion.Panel keepMountedMode="display-none">We wrap it in cloth.</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <ToggleButtons names={accordionDetails} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(AccordionDetailsSection, 321);
