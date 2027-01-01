import {
  Button,
  Modal,
  type ModalBodyProps,
  type ModalCloseButtonProps,
  type ModalContentProps,
  type ModalFooterProps,
  type ModalHeaderProps,
  type ModalOverlayProps,
  type ModalRootProps,
  type ModalTitleProps,
  TextInput,
} from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { opener } from "#/modal-plays.ts";

type ScrollAreaProps = { readonly style: JSX.CSSProperties; readonly children: JSX.Element };

export function ScrollArea(props: ScrollAreaProps) {
  return (
    <div data-scroll-area="" tabindex={0} style={{ ...props.style, overflow: "auto" }}>
      {props.children}
    </div>
  );
}

type ModalSceneProps = {
  readonly root?: Partial<ModalRootProps>;
  readonly overlay?: ModalOverlayProps;
  readonly content?: ModalContentProps;
  readonly header?: ModalHeaderProps;
  readonly title?: ModalTitleProps;
  readonly closeButton?: ModalCloseButtonProps;
  readonly body?: ModalBodyProps;
  readonly footer?: ModalFooterProps;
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
            {props.body?.children ?? <TextInput aria-label="Name" />}
          </Modal.Body>
          <Modal.Footer {...props.footer}>
            {props.footer?.children ?? <Button size="sm">Save</Button>}
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </>
  );
}
