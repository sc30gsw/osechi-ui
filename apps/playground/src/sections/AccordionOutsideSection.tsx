import { Accordion, Button, createAccordion, Group } from "@osechi/core";
import { For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  accordionCommands,
  accordionOutsideId,
  accordionOutsideItems,
} from "#/src/sections/accordion-details-setups.ts";

export function AccordionOutsideSection() {
  const plans = createAccordion({ multiple: true, defaultValue: ["Rooms"] });
  const commands = {
    "Open every item": plans.expandAll,
    "Close every item": plans.collapseAll,
    "Toggle Meals": () => plans.toggle("Meals"),
  } satisfies Record<(typeof accordionCommands)[number], () => void>;
  return (
    <section id={accordionOutsideId} aria-label="Accordion from outside">
      <h2>Accordion from outside</h2>
      <Group mb="md">
        <For each={accordionCommands}>
          {(name) => <Button onClick={() => commands[name]()}>{name}</Button>}
        </For>
      </Group>
      <Accordion controller={plans} variant="separated">
        <For each={accordionOutsideItems}>
          {(name) => (
            <Accordion.Item value={name}>
              <Accordion.Control>{name}</Accordion.Control>
              <Accordion.Panel>{`The plan for ${name.toLowerCase()}.`}</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
      <p>
        Open items: <output>{plans.value().join(", ")}</output>
      </p>
    </section>
  );
}

placeOnPage(AccordionOutsideSection, 322);
