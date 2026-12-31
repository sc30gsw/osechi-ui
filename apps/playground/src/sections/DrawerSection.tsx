import { createSignal, For, Show } from "solid-js";
import { Box, Button, Drawer, Group, ScrollArea, TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const sides = ["left", "right", "top", "bottom"] as const;

const switches = [
  "Pull to close",
  "Escape closes",
  "Handle",
  "Handle inside",
  "Fit the content",
  "Away from the sides",
  "Whole page",
  "Whole page on a phone",
  "Long list",
  "Scroll area",
  "Slow",
] as const;

type Switch = (typeof switches)[number];

const places = Array.from({ length: 40 }, (_, index) => `Place ${index + 1}`);

export function DrawerSection() {
  const [side, setSide] = createSignal<(typeof sides)[number]>("left");
  const [opened, setOpened] = createSignal(false);
  const { has, flip } = createToggles<Switch>(["Pull to close", "Escape closes"]);
  const openAt = (next: (typeof sides)[number]) => {
    setSide(next);
    setOpened(true);
  };

  return (
    <Box component="section" id="drawer" aria-label="Drawer">
      <h2>Drawer</h2>
      <ToggleButtons names={switches} has={has} flip={flip} />
      <Group>
        <For each={sides}>
          {(each) => <Button onClick={() => openAt(each)}>Open at the {each}</Button>}
        </For>
      </Group>
      <p>The app records the drawer as {opened() ? "opened" : "closed"}.</p>
      <Drawer
        label="Places"
        opened={opened()}
        onClose={() => setOpened(false)}
        position={side()}
        withSwipe={has("Pull to close")}
        swipeThreshold={0.3}
        closeOnEscape={has("Escape closes")}
        scrollAreaComponent={has("Scroll area") ? ScrollArea : undefined}
        transitionProps={{
          duration: has("Slow") ? 800 : 250,
          exitDuration: has("Slow") ? 800 : 200,
        }}
        withHandle={has("Handle")}
        dragHandlePosition={has("Handle inside") ? "inside" : "outside"}
        size={has("Fit the content") ? "auto" : "md"}
        offset={has("Away from the sides") ? 12 : 0}
        radius={has("Away from the sides") ? "2xl" : undefined}
        fullScreen={has("Whole page")}
        fullScreenBelow={has("Whole page on a phone") ? "xs" : undefined}
        overlayProps={{ blur: 2 }}
        closeButtonProps={{ "aria-label": "Close places" }}
        withCloseButton
        withOverlay
        portalProps={{ id: "drawer-portal", reuseTargetNode: false }}
        ref={refOf("Drawer")}
      >
        <TextInput aria-label="Search places" />
        <Show when={has("Long list")}>
          <For each={places}>{(place) => <p>{place}</p>}</For>
        </Show>
      </Drawer>
    </Box>
  );
}

placeOnPage(DrawerSection, 196);
