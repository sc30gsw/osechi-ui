import { Accordion, Box } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  accordionNames,
  accordionSection,
  accordionTestIds,
  accordionValues,
  modelledAccordion,
  accordionPanelOf,
  styledItems,
} from "#/src/sections/accordion-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function AccordionSection() {
  const [started, setStarted] = createSignal(0);
  const [ended, setEnded] = createSignal(0);
  const [opened, setOpened] = createSignal<string[]>(["sizes"]);
  return (
    <Box component="section" id={accordionValues.href.slice(1)} aria-label={accordionSection}>
      <h2>
        <a href={accordionValues.href}>{accordionNames.link}</a>
      </h2>
      <h3>{accordionNames.modelled}</h3>
      <Accordion
        ref={refOf("Accordion")}
        data-testid={accordionTestIds.modelled}
        transitionDuration={accordionValues.duration}
        multiple={modelledAccordion.multiple}
        disableCollapse={modelledAccordion.disableCollapse}
        loop={modelledAccordion.loop}
      >
        <For each={modelledAccordion.items}>
          {(item) => (
            <Accordion.Item value={item.value}>
              <Accordion.Control disabled={item.disabled}>{item.label}</Accordion.Control>
              <Accordion.Panel
                onTransitionStart={() => setStarted((count) => count + 1)}
                onTransitionEnd={() => setEnded((count) => count + 1)}
              >
                {accordionPanelOf(item.label)}
              </Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
      <p>
        {accordionNames.started}: <output>{started()}</output>
      </p>
      <p>
        {accordionNames.ended}: <output>{ended()}</output>
      </p>
      <h3>{accordionNames.styled}</h3>
      <Accordion
        data-testid={accordionTestIds.styled}
        multiple
        value={opened()}
        onChange={(next) => setOpened(next)}
        variant="separated"
        chevronPosition="left"
        order={4}
        keepMounted={false}
        transitionDuration={accordionValues.duration}
      >
        <For each={styledItems}>
          {(item) => (
            <Accordion.Item value={item.value}>
              <Accordion.Control>{item.label}</Accordion.Control>
              <Accordion.Panel>{item.panel}</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
      <p>
        {accordionNames.opened}: <output>{opened().join(", ")}</output>
      </p>
    </Box>
  );
}

placeOnPage(AccordionSection, 80);
