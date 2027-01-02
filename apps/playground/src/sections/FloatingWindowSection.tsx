import { Box, Button, FloatingWindow, Group } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  floatingWindowDimensions,
  floatingWindowNames,
  floatingWindowOffset,
  floatingWindowSectionId,
  floatingWindowStart,
} from "#/src/sections/floating-window-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Sideways only", "Stay where it is", "Leave the screen"] as const;

const titleBar = {
  cursor: "move",
  padding: "0.5rem 0.75rem",
  "border-bottom": "1px solid var(--osechi-color-separator)",
} as const;

export function FloatingWindowSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [opened, setOpened] = createSignal(false);
  const [counted, setCounted] = createSignal(0);
  const [moving, setMoving] = createSignal(false);
  const [place, setPlace] = createSignal("");
  const [size, setSize] = createSignal("");
  const move: { to?: (edges: { top?: number; right?: number }) => void } = {};
  return (
    <section id={floatingWindowSectionId} aria-label="FloatingWindow">
      <h2>FloatingWindow</h2>
      <Group>
        <Button
          aria-pressed={opened() ? "true" : "false"}
          onClick={() => setOpened((shown) => !shown)}
        >
          {floatingWindowNames.open}
        </Button>
        <Button
          onClick={() => move.to?.({ top: floatingWindowOffset, right: floatingWindowOffset })}
        >
          {floatingWindowNames.corner}
        </Button>
      </Group>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <p>
        Place: <output aria-label={floatingWindowNames.place}>{place()}</output>, size:{" "}
        <output aria-label={floatingWindowNames.size}>{size()}</output>
      </p>
      <FloatingWindow
        ref={refOf("FloatingWindow")}
        aria-label={floatingWindowNames.card}
        withinPortal={false}
        constrainToViewport={false}
        enabled={false}
        pos="relative"
        initialPosition={{ top: 0, left: 0 }}
        zIndex={0}
        p="md"
        radius="xl"
        shadow="lg"
        dimensions={{ initialWidth: 240, minWidth: 160, maxWidth: 320 }}
      >
        A card in the page that you can make wider.
        <FloatingWindow.ResizeHandle ref={refOf("FloatingWindowResizeHandle")} />
      </FloatingWindow>
      <Show when={opened()}>
        <FloatingWindow
          aria-label={floatingWindowNames.window}
          portalProps={{ reuseTargetNode: false, id: `${floatingWindowSectionId}-portal` }}
          initialPosition={floatingWindowStart}
          constrainToViewport={!has("Leave the screen")}
          constrainOffset={floatingWindowOffset}
          enabled={!has("Stay where it is")}
          axis={has("Sideways only") ? "x" : undefined}
          dragHandleSelector="[data-title]"
          excludeDragHandleSelector="button"
          dimensions={floatingWindowDimensions}
          setPositionRef={(setPosition) => (move.to = setPosition)}
          onDragStart={() => setMoving(true)}
          onDragEnd={() => setMoving(false)}
          onPositionChange={({ x, y }) => setPlace(`${Math.round(x)}, ${Math.round(y)}`)}
          onResizeStart={() => setSize("resizing")}
          onSizeChange={({ width, height }) =>
            setSize(`${Math.round(width)} × ${Math.round(height)}`)
          }
          onResizeEnd={() => setSize((shown) => `${shown}, done`)}
          withBorder
        >
          <div data-title style={titleBar}>
            <span aria-hidden="true">⠿ </span>
            <span>{floatingWindowNames.title}</span>{" "}
            <Button size="xs" onClick={() => setCounted((times) => times + 1)}>
              {floatingWindowNames.check}
            </Button>
          </div>
          <Box p="sm">
            Counted {counted()} times. Socks, a towel, the tickets.
            <Show when={moving()}> Moving.</Show>
          </Box>
          <FloatingWindow.ResizeHandle aria-label={floatingWindowNames.handle} />
        </FloatingWindow>
      </Show>
    </section>
  );
}

placeOnPage(FloatingWindowSection, 102);
