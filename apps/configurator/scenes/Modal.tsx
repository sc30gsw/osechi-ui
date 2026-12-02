import { Button, Modal, type ModalProps, TextInput } from "@solix/core";
import { createSignal } from "solid-js";

export function Demo(props: ModalProps) {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>Open settings</Button>
      <Modal {...props} opened={opened()} onClose={() => setOpened(false)}>
        <TextInput aria-label="Name" />
      </Modal>
    </>
  );
}
