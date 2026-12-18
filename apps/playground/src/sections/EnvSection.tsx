import { Box, Button, Collapse, OptionalPortal, OsechiProvider } from "@osechi/core";
import { createSignal, For } from "solid-js";
import {
  caseName,
  collapseText,
  envCases,
  envHeading,
  envId,
  envSection,
  portalledText,
  toggleName,
} from "#/src/sections/env-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

function EnvCase(props: { env: "default" | "test"; label: string }) {
  const [expanded, setExpanded] = createSignal(true);
  return (
    <OsechiProvider env={props.env}>
      <section aria-label={caseName(props.label)}>
        <Button onClick={() => setExpanded((now) => !now)}>{toggleName(props.label)}</Button>
        <Collapse expanded={expanded()} transitionDuration={3000}>
          {collapseText(props.label)}
        </Collapse>
        <OptionalPortal>{portalledText(props.label)}</OptionalPortal>
      </section>
    </OsechiProvider>
  );
}

export function EnvSection() {
  return (
    <Box component="section" id={envId} aria-label={envSection}>
      <h2>
        <a href={envHeading.href}>{envHeading.link}</a>
      </h2>
      <For each={envCases}>{(item) => <EnvCase env={item.env} label={item.label} />}</For>
    </Box>
  );
}

placeOnPage(EnvSection, 110);
