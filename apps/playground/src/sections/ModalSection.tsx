import { createSignal } from "solid-js";
import { Box, Button, Modal, TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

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
  const { has, flip } = createToggles<Switch>(switches);

  return (
    <Box component="section" id="modal" aria-label="Modal">
      <h2>Modal</h2>
      <ToggleButtons names={switches} has={has} flip={flip} />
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
