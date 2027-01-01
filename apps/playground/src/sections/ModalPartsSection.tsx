import { createSignal } from "solid-js";
import { Box, Button, Modal, TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import {
  modalPartsCloseButtons,
  modalPartsContents,
  modalPartsOverlays,
  modalPartsRoots,
} from "#/src/sections/modal-look-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

export function ModalPartsSection() {
  const [opened, setOpened] = createSignal(false);
  const roots = createToggles<keyof typeof modalPartsRoots>([]);
  const overlays = createToggles<keyof typeof modalPartsOverlays>([]);
  const contents = createToggles<keyof typeof modalPartsContents>([]);
  const closeButtons = createToggles<keyof typeof modalPartsCloseButtons>([]);
  const [entered, setEntered] = createSignal(0);
  const [exited, setExited] = createSignal(0);

  return (
    <Box component="section" id="modal-parts" aria-label="Modal built from parts">
      <h2>Modal built from parts</h2>
      <ToggleButtons names={namesOf(modalPartsRoots)} has={roots.has} flip={roots.flip} />
      <ToggleButtons names={namesOf(modalPartsOverlays)} has={overlays.has} flip={overlays.flip} />
      <ToggleButtons names={namesOf(modalPartsContents)} has={contents.has} flip={contents.flip} />
      <ToggleButtons
        names={namesOf(modalPartsCloseButtons)}
        has={closeButtons.has}
        flip={closeButtons.flip}
      />
      <Button onClick={() => setOpened(true)}>Open profile</Button>
      <p>The app records the profile as {opened() ? "opened" : "closed"}.</p>
      <p>
        The profile finished opening {entered()} times and closing {exited()} times.
      </p>
      <Modal.Root
        opened={opened()}
        onClose={() => setOpened(false)}
        keepMounted
        {...propsOf(modalPartsRoots, roots.has)}
        onEnterTransitionEnd={() => setEntered((count) => count + 1)}
        onExitTransitionEnd={() => setExited((count) => count + 1)}
        portalProps={{ id: "modal-parts-portal", reuseTargetNode: false }}
        ref={refOf("ModalRoot")}
      >
        <Modal.Overlay {...propsOf(modalPartsOverlays, overlays.has)} ref={refOf("ModalOverlay")}>
          <span style={{ color: "white", "background-color": "black" }}>Your profile is open</span>
        </Modal.Overlay>
        <Modal.Content {...propsOf(modalPartsContents, contents.has)} ref={refOf("ModalContent")}>
          <Modal.Header ref={refOf("ModalHeader")}>
            <Modal.Title ref={refOf("ModalTitle")}>Profile</Modal.Title>
            <Modal.CloseButton
              aria-label="Close profile"
              size="lg"
              variant="subtle"
              {...propsOf(modalPartsCloseButtons, closeButtons.has)}
              ref={refOf("ModalCloseButton")}
            />
          </Modal.Header>
          <Modal.Body ref={refOf("ModalBody")}>
            <TextInput aria-label="Nickname" />
          </Modal.Body>
          <Modal.Footer ref={refOf("ModalFooter")}>
            <Button onClick={() => setOpened(false)}>Done</Button>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </Box>
  );
}

placeOnPage(ModalPartsSection, 190);
