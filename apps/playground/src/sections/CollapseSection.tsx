import { Box, Button, Collapse, Group } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { collapseNames, collapseSection, collapseValues } from "#/src/sections/collapse-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const size = `${collapseValues.contentSize}px`;

export function CollapseSection() {
  const [expanded, setExpanded] = createSignal(true);
  const [started, setStarted] = createSignal(0);
  const [ended, setEnded] = createSignal(0);
  return (
    <Box component="section" id={collapseValues.href.slice(1)} aria-label={collapseSection}>
      <h2>
        <a href={collapseValues.href}>{collapseNames.link}</a>
      </h2>
      <Button
        aria-expanded={expanded() ? "true" : "false"}
        onClick={() => setExpanded((shown) => !shown)}
      >
        {collapseNames.toggle}
      </Button>
      <p>
        {collapseNames.started}: <output>{started()}</output>
      </p>
      <p>
        {collapseNames.ended}: <output>{ended()}</output>
      </p>
      <Collapse
        ref={refOf("Collapse")}
        expanded={expanded()}
        transitionDuration={collapseValues.duration}
        onTransitionStart={() => setStarted((count) => count + 1)}
        onTransitionEnd={() => setEnded((count) => count + 1)}
      >
        <p style={{ height: size, margin: 0 }}>{collapseNames.vertical}</p>
      </Collapse>
      <Group align="flex-start" wrap="nowrap">
        <Collapse
          expanded={expanded()}
          orientation="horizontal"
          transitionDuration={collapseValues.duration}
        >
          <p style={{ width: size, margin: 0 }}>{collapseNames.horizontal}</p>
        </Collapse>
        <Collapse
          role="group"
          aria-label={collapseNames.unmountedRegion}
          expanded={expanded()}
          keepMounted={false}
          transitionDuration={collapseValues.duration}
        >
          <p style={{ height: size, margin: 0 }}>{collapseNames.unmounted}</p>
        </Collapse>
        <Collapse
          role="group"
          aria-label={collapseNames.displayNoneRegion}
          expanded={expanded()}
          keepMountedMode="display-none"
          transitionDuration={collapseValues.duration}
        >
          <p style={{ height: size, margin: 0 }}>{collapseNames.displayNone}</p>
        </Collapse>
      </Group>
    </Box>
  );
}

placeOnPage(CollapseSection, 90);
