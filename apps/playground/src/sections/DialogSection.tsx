import { Button, Dialog, Group, Text, TextInput } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Close button",
  "Bottom left",
  "Narrow",
  "No border or shadow",
  "Small radius",
  "Keep in the document",
  "Slide up slowly",
] as const;

const text = "Get a letter when a new tea comes in";

export function DialogSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>(["Close button"]);
  const [opened, setOpened] = createSignal(false);
  return (
    <section id="dialog" aria-label="Dialog">
      <h2>Dialog</h2>
      <Button onClick={() => setOpened((shown) => !shown)}>Letters</Button>
      <p>The state that the app holds: {opened() ? "open" : "closed"}</p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <div
        style={{ contain: "paint", padding: "1rem", border: "2px dashed #4a90e2", height: "9rem" }}
      >
        A card that stands in for the window
        <Dialog ref={refOf("Dialog")} opened withinPortal={false} transitionProps={{ duration: 0 }}>
          The tea of the day is Gyokuro.
        </Dialog>
      </div>
      <Dialog
        data-testid="dialog-letters"
        role="dialog"
        aria-label={text}
        opened={opened()}
        onClose={() => setOpened(false)}
        withCloseButton={has("Close button")}
        closeButtonProps={{ "aria-label": "Close the letter" }}
        position={has("Bottom left") ? { bottom: 20, left: 20 } : undefined}
        withSafeArea
        zIndex={300}
        portalProps={{ reuseTargetNode: false, id: "dialog-portal" }}
        size={has("Narrow") ? 260 : undefined}
        shadow={has("No border or shadow") ? "none" : undefined}
        withBorder={!has("No border or shadow")}
        radius={has("Small radius") ? "sm" : undefined}
        keepMounted={has("Keep in the document")}
        transitionProps={
          has("Slide up slowly") ? { transition: "slide-up", duration: 600 } : undefined
        }
      >
        <Text size="sm" fw={500} mb="xs" pe="xl">
          {text}
        </Text>
        <Group align="flex-end">
          <TextInput aria-label="Your address" flex={1} />
          <Show when={!has("Narrow")}>
            <Button>Send</Button>
          </Show>
        </Group>
      </Dialog>
    </section>
  );
}

placeOnPage(DialogSection, 102);
