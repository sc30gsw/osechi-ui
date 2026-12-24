import { createSignal } from "solid-js";
import { Box, Button, Modal, TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ModalPartsSection() {
  const [opened, setOpened] = createSignal(false);

  return (
    <Box component="section" id="modal-parts" aria-label="Modal built from parts">
      <h2>Modal built from parts</h2>
      <Button onClick={() => setOpened(true)}>Open profile</Button>
      <p>The app records the profile as {opened() ? "opened" : "closed"}.</p>
      <Modal.Root
        opened={opened()}
        onClose={() => setOpened(false)}
        keepMounted
        portalProps={{ id: "modal-parts-portal", reuseTargetNode: false }}
        ref={refOf("ModalRoot")}
      >
        <Modal.Overlay ref={refOf("ModalOverlay")} />
        <Modal.Content ref={refOf("ModalContent")}>
          <Modal.Header ref={refOf("ModalHeader")}>
            <Modal.Title ref={refOf("ModalTitle")}>Profile</Modal.Title>
            <Modal.CloseButton
              aria-label="Close profile"
              size="lg"
              variant="transparent"
              ref={refOf("ModalCloseButton")}
            />
          </Modal.Header>
          <Modal.Body ref={refOf("ModalBody")}>
            <TextInput aria-label="Nickname" />
          </Modal.Body>
        </Modal.Content>
      </Modal.Root>
    </Box>
  );
}

placeOnPage(ModalPartsSection, 190);
