import { Accordion, Box, Button, Group } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  accordionNames,
  accordionSection,
  accordionTestIds,
  accordionValues,
  modelledAccordion,
  keptAccordion,
  accordionPanelOf,
  bareItems,
  stillItems,
  styledItems,
} from "#/src/sections/accordion-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const { address, payment } = stillItems;

export function AccordionSection() {
  const [started, setStarted] = createSignal(0);
  const [ended, setEnded] = createSignal(0);
  const [edits, setEdits] = createSignal(0);
  const [opened, setOpened] = createSignal<string[]>(["sizes"]);
  return (
    <Box component="section" id={accordionValues.href.slice(1)} aria-label={accordionSection}>
      <h2>
        <a href={accordionValues.href}>{accordionNames.link}</a>
      </h2>
      <h3>{accordionNames.modelled}</h3>
      <Accordion
        ref={refOf("Accordion")}
        aria-label={accordionNames.modelled}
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
      <h3>{accordionNames.kept}</h3>
      <Accordion
        aria-label={accordionNames.kept}
        data-testid={accordionTestIds.kept}
        transitionDuration={accordionValues.duration}
        multiple={keptAccordion.multiple}
        disableCollapse={keptAccordion.disableCollapse}
        loop={keptAccordion.loop}
        keepMounted={false}
      >
        <For each={keptAccordion.items}>
          {(item) => (
            <Accordion.Item value={item.value}>
              <Accordion.Control disabled={item.disabled}>{item.label}</Accordion.Control>
              <Accordion.Panel>{accordionPanelOf(item.label)}</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
      <h3>{accordionNames.styled}</h3>
      <Accordion
        aria-label={accordionNames.styled}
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
      <h3>{accordionNames.bare}</h3>
      <Accordion
        aria-label={accordionNames.bare}
        data-testid={accordionTestIds.bare}
        unstyled
        chevron={null}
        transitionDuration={accordionValues.duration}
        defaultValue="gift"
      >
        <For each={bareItems}>
          {(item) => (
            <Accordion.Item value={item.value}>
              <Accordion.Control>{item.label}</Accordion.Control>
              <Accordion.Panel>{item.panel}</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
      <h3>{accordionNames.still}</h3>
      <Accordion
        aria-label={accordionNames.still}
        data-testid={accordionTestIds.still}
        chevronSize={accordionValues.chevronSize}
        chevronIconSize={accordionValues.chevronIconSize}
        disableChevronRotation
        transitionDuration={accordionValues.duration}
      >
        <Accordion.Item value={address.value}>
          <Group gap="xs" wrap="nowrap">
            <Accordion.Control>{address.label}</Accordion.Control>
            <Button variant="subtle" flex="none" onClick={() => setEdits((count) => count + 1)}>
              {accordionNames.edit}
            </Button>
          </Group>
          <Accordion.Panel>{address.panel}</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value={payment.value}>
          <Accordion.Control icon={payment.icon}>{payment.label}</Accordion.Control>
          <Accordion.Panel>{payment.panel}</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <p>
        {accordionNames.edited}: <output>{edits()}</output>
      </p>
    </Box>
  );
}

placeOnPage(AccordionSection, 80);
