import {
  Box,
  Button,
  createDirection,
  FloatingIndicator,
  Group,
  UnstyledButton,
} from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { placeOnPage } from "#/src/section-order.ts";

const toggles = [
  "Nothing chosen",
  "A slide of 2 seconds",
  "A longer first label",
  "The first range last",
  "Narrow, on several rows",
  "Hidden",
] as const;

type Toggle = (typeof toggles)[number];

const ranges = ["Day", "Week", "Month", "Whole year"] as const;
type Range = (typeof ranges)[number];

function GrowingRanges() {
  let parent!: HTMLElement;
  let target!: HTMLElement;
  const [grown, setGrown] = createSignal(false);
  return (
    <Box mt="md">
      <Button mb="xs" onClick={() => setGrown((now) => !now)}>
        Grow the second one
      </Button>
      <Group
        ref={(element: HTMLElement) => (parent = element)}
        data-testid="floating-indicator-growing"
        pos="relative"
        w="fit-content"
        p={4}
        bg="var(--osechi-color-fill)"
        bdrs="md"
        style={{
          transform: grown() ? "none" : "scale(0.8)",
          "transform-origin": "0 0",
          transition: "transform 0.6s",
        }}
      >
        <Box
          ref={(element: HTMLElement) => (target = element)}
          data-testid="floating-indicator-growing-target"
          pos="relative"
          px="md"
          py="xs"
          style={{ "z-index": 1 }}
        >
          Shown once it has grown
        </Box>
        <FloatingIndicator
          target={target}
          parent={parent}
          displayAfterTransitionEnd
          data-testid="floating-indicator-waiting"
          bg="var(--osechi-color-segment)"
          bdrs="md"
        />
      </Group>
    </Box>
  );
}

export function FloatingIndicatorSection() {
  const { dir, toggleDirection } = createDirection();
  const { has, flip } = createToggles<Toggle>([]);
  const [parent, setParent] = createSignal<HTMLElement>();
  const [controls, setControls] = createSignal<Partial<Record<Range, HTMLElement>>>({});
  const [chosen, setChosen] = createSignal<Range>("Day");
  const [slides, setSlides] = createSignal({ started: 0, ended: 0 });
  const order = () => (has("The first range last") ? [...ranges.slice(1), ranges[0]] : [...ranges]);
  return (
    <section id="floating-indicator" aria-label="FloatingIndicator">
      <h2>FloatingIndicator</h2>
      <Group
        ref={setParent}
        role="group"
        aria-label="Range"
        data-testid="floating-indicator-parent"
        display={has("Hidden") ? "none" : undefined}
        pos="relative"
        gap={4}
        p={4}
        mb="md"
        w={has("Narrow, on several rows") ? "11rem" : "fit-content"}
        bg="var(--osechi-color-fill)"
        bdrs="md"
      >
        <For each={order()}>
          {(range) => (
            <UnstyledButton
              ref={(control: HTMLElement) => {
                setControls((known) => ({ ...known, [range]: control }));
              }}
              aria-pressed={chosen() === range && !has("Nothing chosen") ? "true" : "false"}
              onClick={() => setChosen(range)}
              px="md"
              py="xs"
              pos="relative"
              style={{ "z-index": 1 }}
            >
              {range === "Day" && has("A longer first label") ? "Wednesday, today" : range}
            </UnstyledButton>
          )}
        </For>
        <FloatingIndicator
          ref={refOf("FloatingIndicator")}
          target={has("Nothing chosen") ? undefined : controls()[chosen()]}
          parent={parent()}
          transitionDuration={has("A slide of 2 seconds") ? 2000 : undefined}
          onTransitionStart={() => setSlides((now) => ({ ...now, started: now.started + 1 }))}
          onTransitionEnd={() => setSlides((now) => ({ ...now, ended: now.ended + 1 }))}
          data-testid="floating-indicator-live"
          bg="var(--osechi-color-segment)"
          bdrs="md"
        />
      </Group>
      <p data-testid="floating-indicator-slides">
        Slides started: {slides().started}, ended: {slides().ended}
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Button
        mt="xs"
        aria-pressed={dir() === "rtl" ? "true" : "false"}
        onClick={() => toggleDirection()}
      >
        The page from right to left
      </Button>
      <GrowingRanges />
    </section>
  );
}

placeOnPage(FloatingIndicatorSection, 49);
