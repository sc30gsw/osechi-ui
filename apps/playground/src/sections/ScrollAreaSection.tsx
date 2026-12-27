import { Button, Group, ScrollArea, type ScrollAreaProps, Text } from "@osechi/core";
import { createDisclosure } from "@osechi/primitives";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Always show scrollbars",
  "Fade the edges",
  "Fade further in",
  "Room for scrollbars",
  "Thick scrollbars",
  "Scrollbar on the left",
  "Vertical only",
  "Keep the page still at the ends",
] as const;

type Toggle = (typeof toggles)[number];

const releases = Array.from({ length: 30 }, (_, index) => `Release 1.${30 - index}.0`);

export function ScrollAreaSection() {
  const { has, flip } = createToggles<Toggle>(["Always show scrollbars"]);
  const [edge, setEdge] = createSignal("none yet");
  const [position, setPosition] = createSignal({ x: 0, y: 0 });
  const [opened, { toggle }] = createDisclosure(true);
  const settings = (): Partial<ScrollAreaProps> => ({
    scrollFade: has("Fade the edges") || has("Fade further in"),
    scrollFadeSize: has("Fade further in") ? 80 : undefined,
    offsetScrollbars: has("Room for scrollbars"),
    scrollbarSize: has("Thick scrollbars") ? 20 : undefined,
    verticalScrollbarPosition: has("Scrollbar on the left") ? "left" : undefined,
    scrollbars: has("Vertical only") ? "y" : "xy",
    overscrollBehavior: has("Keep the page still at the ends") ? "contain" : undefined,
  });
  let viewport: HTMLElement | undefined;
  const [messages, setMessages] = createSignal(2);
  const [overflows, setOverflows] = createSignal(false);
  return (
    <section id="scroll-area" aria-label="ScrollArea">
      <h2>ScrollArea</h2>
      <Show when={opened()}>
        <ScrollArea
          ref={refOf("ScrollArea")}
          data-testid="scroll-area"
          h={200}
          w={320}
          mb="md"
          bg="surface"
          bdrs="xl"
          type={has("Always show scrollbars") ? "always" : "hover"}
          scrollHideDelay={300}
          {...settings()}
          viewportRef={(element) => (viewport = element)}
          viewportProps={{ role: "region", "aria-label": "Releases" }}
          startScrollPosition={position()}
          onScrollPositionChange={(next) => setPosition(next)}
          onTopReached={() => setEdge("top")}
          onBottomReached={() => setEdge("bottom")}
          onLeftReached={() => setEdge("left")}
          onRightReached={() => setEdge("right")}
        >
          <For each={releases}>
            {(release) => (
              <Text w={480}>{release}: fixes and small changes since the one before it</Text>
            )}
          </For>
        </ScrollArea>
      </Show>
      <Text>
        Last edge reached: <output data-testid="scroll-area-edge">{edge()}</output>
      </Text>
      <Text>
        Scrolled down by: <span data-testid="scroll-area-position">{Math.round(position().y)}</span>
      </Text>
      <Group mb="md">
        <Button
          disabled={!opened()}
          onClick={() => viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" })}
        >
          Go to the first release
        </Button>
        <Button onClick={toggle}>{opened() ? "Close the list" : "Open it where it was"}</Button>
      </Group>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <h3>Grows with its content</h3>
      <ScrollArea.Autosize
        ref={refOf("ScrollAreaAutosize")}
        data-testid="scroll-area-autosize"
        mah={140}
        w={320}
        mb="md"
        bg="surface"
        bdrs="xl"
        type="auto"
        scrollHideDelay={300}
        {...settings()}
        viewportProps={{ role: "region", "aria-label": "Messages" }}
        onOverflowChange={(overflows) => setOverflows(overflows)}
      >
        <For each={Array.from({ length: messages() }, (_, index) => `Message ${index + 1}`)}>
          {(message) => <Text>{message}</Text>}
        </For>
      </ScrollArea.Autosize>
      <Text>
        Messages overflow:{" "}
        <output data-testid="scroll-area-overflows">{overflows() ? "yes" : "no"}</output>
      </Text>
      <Group>
        <Button onClick={() => setMessages((count) => count + 6)}>Add messages</Button>
        <Button onClick={() => setMessages(2)}>Clear messages</Button>
      </Group>
    </section>
  );
}

placeOnPage(ScrollAreaSection, 67);
