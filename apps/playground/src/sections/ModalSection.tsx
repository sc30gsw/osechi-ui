import { createSignal } from "solid-js";
import { Box, Button, Modal, TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { placeOnPage } from "#/src/section-order.ts";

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

const layouts = ["Centered", "Full screen"] as const;

type Layout = (typeof layouts)[number];

export function ModalSection() {
  const [modalOpened, setModalOpened] = createSignal(false);
  const { has, flip } = createToggles<Switch>(switches);
  const layout = createToggles<Layout>([]);
  const [entered, setEntered] = createSignal(0);
  const [exited, setExited] = createSignal(0);

  return (
    <Box component="section" id="modal" aria-label="Modal">
      <h2>Modal</h2>
      <ToggleButtons names={switches} has={has} flip={flip} />
      <ToggleButtons names={layouts} has={layout.has} flip={layout.flip} />
      <Button onClick={() => setModalOpened(true)}>Open modal</Button>
      <p>The app records the modal as {modalOpened() ? "opened" : "closed"}.</p>
      <p>
        The modal finished opening {entered()} times and closing {exited()} times.
      </p>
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
        centered={layout.has("Centered")}
        fullScreen={layout.has("Full screen")}
        onEnterTransitionEnd={() => setEntered((count) => count + 1)}
        onExitTransitionEnd={() => setExited((count) => count + 1)}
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

placeOnPage(ModalSection, 180);
