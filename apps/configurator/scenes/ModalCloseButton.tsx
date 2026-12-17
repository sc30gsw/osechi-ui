import { Button, Modal, type ModalCloseButtonProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: ModalCloseButtonProps) {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>Open settings</Button>
      <Modal.Root opened={opened()} onClose={() => setOpened(false)} keepMounted>
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>Settings</Modal.Title>
            <Modal.CloseButton {...props} />
          </Modal.Header>
          <Modal.Body>Settings body</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    </>
  );
}
