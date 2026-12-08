import { Modal, type ModalProps, TextInput } from "@osechi/core";

export function Demo(props: ModalProps) {
  return (
    <Modal {...props}>
      <TextInput aria-label="Name" />
    </Modal>
  );
}
