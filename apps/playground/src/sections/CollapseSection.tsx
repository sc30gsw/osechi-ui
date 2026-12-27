import { Box, Button, Collapse, Group } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { collapseNames, collapseSection, collapseValues } from "#/src/sections/collapse-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const size = `${collapseValues.contentSize}px`;

const motions = ["Without the fade", "At an even speed"] as const;

type Motion = (typeof motions)[number];

function Disclosure(props: {
  readonly label: string;
  readonly has: (motion: Motion) => boolean;
  readonly children: JSX.Element;
}) {
  const [expanded, setExpanded] = createSignal(false);
  return (
    <>
      <Button
        variant="outline"
        aria-expanded={expanded() ? "true" : "false"}
        onClick={() => setExpanded((shown) => !shown)}
      >
        {props.label}
      </Button>
      <Collapse
        role="group"
        aria-label={props.label}
        expanded={expanded()}
        animateOpacity={!props.has("Without the fade")}
        transitionDuration={collapseValues.duration}
        transitionTimingFunction={props.has("At an even speed") ? "linear" : undefined}
      >
        {props.children}
      </Collapse>
    </>
  );
}

export function CollapseSection() {
  const { has, flip } = createToggles<Motion>([]);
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
        pos="relative"
        w={collapseValues.verticalWidth}
        transitionDuration={collapseValues.duration}
        onTransitionStart={() => setStarted((count) => count + 1)}
        onTransitionEnd={() => setEnded((count) => count + 1)}
      >
        <p style={{ height: size, margin: 0 }}>{collapseNames.vertical}</p>
        <span
          style={{
            position: "absolute",
            "inset-block-start": "0",
            "inset-inline-start": "100%",
            "white-space": "nowrap",
          }}
        >
          {collapseNames.outside}
        </span>
      </Collapse>
      <Group align="flex-start" wrap="nowrap">
        <Collapse
          expanded={expanded()}
          orientation="horizontal"
          style="display: flex"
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
      <h3>{collapseNames.nested}</h3>
      <Disclosure label={collapseNames.outer} has={has}>
        <Box p="sm">
          <p>{collapseNames.outerContent}</p>
          <Disclosure label={collapseNames.inner} has={has}>
            <p>{collapseNames.innerContent}</p>
          </Disclosure>
        </Box>
      </Disclosure>
      <ToggleButtons names={motions} has={has} flip={flip} />
    </Box>
  );
}

placeOnPage(CollapseSection, 90);
