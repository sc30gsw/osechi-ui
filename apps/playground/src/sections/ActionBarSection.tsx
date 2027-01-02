import { ActionBar, Box, Button, Checkbox, CloseIcon, Modal, TextInput } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = [
  "Close on Escape",
  "At the left",
  "With a line around",
  "Keep the note",
  "Slide up",
  "Hold the drafts",
] as const;

const orders = ["Tea", "Rice", "Beans"] as const;

type Order = (typeof orders)[number];

export function ActionBarSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const [chosen, setChosen] = createSignal<readonly Order[]>([]);
  const [asked, setAsked] = createSignal(false);
  const [drafts, setDrafts] = createSignal(true);
  const choose = (order: Order) =>
    setChosen((before) =>
      before.includes(order) ? before.filter((other) => other !== order) : [...before, order],
    );
  return (
    <section id="action-bar" aria-label="ActionBar">
      <h2>ActionBar</h2>
      <ToggleButtons names={settings} has={has} flip={flip} />
      <p>Choose an order: a bar with what you can do with it comes in at the bottom.</p>
      <For each={orders}>
        {(order) => (
          <Checkbox
            label={order}
            checked={chosen().includes(order)}
            onChange={() => choose(order)}
          />
        )}
      </For>
      <ActionBar
        data-testid="orders-bar"
        aria-label="Chosen orders"
        opened={chosen().length > 0}
        onClose={() => setChosen([])}
        announcement={`${chosen().length} chosen`}
        closeOnEscape={has("Close on Escape")}
        keepMounted={has("Keep the note")}
        withBorder={has("With a line around")}
        position={has("At the left") ? { bottom: 20, left: 20 } : undefined}
        transitionProps={has("Slide up") ? { transition: "slide-up", duration: 300 } : undefined}
        portalProps={{ reuseTargetNode: false, id: "action-bar-portal" }}
      >
        <span>{chosen().length} chosen</span>
        <ActionBar.Divider />
        <TextInput aria-label="Note" placeholder="Note" w={90} />
        <Button onClick={() => setAsked(true)}>Delete</Button>
        <ActionBar.CloseButton aria-label="Clear the choice" />
      </ActionBar>
      <Modal
        label="Delete the orders?"
        opened={asked()}
        onClose={() => setAsked(false)}
        portalProps={{
          reuseTargetNode: false,
          id: "action-bar-question",
          class: "action-bar-portal",
        }}
      >
        They cannot be brought back.
      </Modal>
      <p>The card stands in for the window, so its bar keeps to the card's own bottom edge.</p>
      <Box h={140} p="md" style={{ contain: "paint", border: "2px dashed #4a90e2" }}>
        <Show when={!drafts()} fallback="Your drafts">
          <Button onClick={() => setDrafts(true)}>Choose the drafts again</Button>
        </Show>
        <ActionBar
          ref={refOf("ActionBar")}
          aria-label="Chosen drafts"
          opened={drafts()}
          onClose={() => setDrafts(false)}
          withinPortal={false}
          radius="md"
          shadow="xs"
          zIndex={1}
          affixProps={{ withSafeArea: false }}
        >
          2 drafts
          <ActionBar.Divider ref={refOf("ActionBarDivider")} />
          <ActionBar.CloseButton
            ref={refOf("ActionBarCloseButton")}
            size="lg"
            variant="transparent"
            radius="sm"
            icon={<CloseIcon />}
            iconSize={14}
            disabled={has("Hold the drafts")}
          />
        </ActionBar>
      </Box>
    </section>
  );
}

placeOnPage(ActionBarSection, 102);
