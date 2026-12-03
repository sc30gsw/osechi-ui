import { Modal, type ModalProps, TextInput } from "@solix/core";

export function Demo(props: ModalProps) {
  return (
    <Modal {...props}>
      <TextInput aria-label="Name" />
    </Modal>
  );
}
