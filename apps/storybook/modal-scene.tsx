import {
  Button,
  Modal,
  type ModalBodyProps,
  type ModalCloseButtonProps,
  type ModalContentProps,
  type ModalHeaderProps,
  type ModalOverlayProps,
  type ModalRootProps,
  type ModalTitleProps,
  TextInput,
} from "@osechi/core";
import { createSignal } from "solid-js";
import { opener } from "#/modal-plays.ts";

type ModalSceneProps = {
  readonly root?: Partial<ModalRootProps>;
  readonly overlay?: ModalOverlayProps;
  readonly content?: ModalContentProps;
  readonly header?: ModalHeaderProps;
  readonly title?: ModalTitleProps;
  readonly closeButton?: ModalCloseButtonProps;
  readonly body?: ModalBodyProps;
};

export function ModalScene(props: ModalSceneProps) {
  const [opened, setOpened] = createSignal(() => props.root?.opened ?? false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>{opener}</Button>
      <Modal.Root
        {...props.root}
        opened={opened()}
        onClose={() => {
          props.root?.onClose?.();
          setOpened(false);
        }}
      >
        <Modal.Overlay {...props.overlay} />
        <Modal.Content {...props.content}>
          <Modal.Header {...props.header}>
            <Modal.Title {...props.title}>Settings</Modal.Title>
            <Modal.CloseButton {...props.closeButton} />
          </Modal.Header>
          <Modal.Body {...props.body}>
            <TextInput aria-label="Name" />
          </Modal.Body>
        </Modal.Content>
      </Modal.Root>
    </>
  );
}
