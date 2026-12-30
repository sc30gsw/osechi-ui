import { Button, createModalsStack, Modal, ModalStack, type ModalStackProps } from "@osechi/core";

export function Demo(props: ModalStackProps) {
  const stack = createModalsStack(["first", "second", "third"]);
  return (
    <ModalStack {...props}>
      <Button onClick={() => stack.open("first")}>Open first</Button>
      <Modal {...stack.register("first")} label="First">
        <Button onClick={() => stack.open("second")}>Open second</Button>
      </Modal>
      <Modal {...stack.register("second")} label="Second">
        <Button onClick={() => stack.open("third")}>Open third</Button>
      </Modal>
      <Modal {...stack.register("third")} label="Third">
        Third body
      </Modal>
    </ModalStack>
  );
}
