import { createSignal, For } from "solid-js";
import { Box, Button, Group, Modal, TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";

const switches = [
  "Escape closes",
  "Press outside closes",
  "Close button",
  "Overlay",
  "Trap focus",
  "Return focus",
  "Lock scroll",
  "Keep mounted",
] as const;

type Switch = (typeof switches)[number];

export function ModalSection() {
  const [modalOpened, setModalOpened] = createSignal(false);
  const [on, setOn] = createSignal<ReadonlySet<Switch>>(new Set<Switch>(switches));
  const flip = (name: Switch) =>
    setOn((current) => {
      const next = new Set(current);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const has = (name: Switch) => on().has(name);

  return (
    <Box component="section" id="modal" aria-label="Modal">
      <h2>Modal</h2>
      <Group>
        <For each={switches}>
          {(name) => (
            <Button aria-pressed={has(name) ? "true" : "false"} onClick={() => flip(name)}>
              {name}
            </Button>
          )}
        </For>
      </Group>
      <Button onClick={() => setModalOpened(true)}>Open modal</Button>
      <p>The app records the modal as {modalOpened() ? "opened" : "closed"}.</p>
      <Modal
        label="Settings"
        keepMounted={has("Keep mounted")}
        closeOnEscape={has("Escape closes")}
        closeOnClickOutside={has("Press outside closes")}
        withCloseButton={has("Close button")}
        withOverlay={has("Overlay")}
        trapFocus={has("Trap focus")}
        returnFocus={has("Return focus")}
        lockScroll={has("Lock scroll")}
        opened={modalOpened()}
        onClose={() => setModalOpened(false)}
        ref={refOf("Modal")}
      >
        <TextInput aria-label="Name" />
        <p>Modal content</p>
      </Modal>
      <Button>Page behind</Button>
    </Box>
  );
}
