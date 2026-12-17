import { Modal, type ModalRootProps } from "@osechi/core";

export function Demo(props: ModalRootProps) {
  return (
    <Modal.Root {...props}>
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>Settings</Modal.Title>
          <Modal.CloseButton />
        </Modal.Header>
        <Modal.Body>Settings body</Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}
