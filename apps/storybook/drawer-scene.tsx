import {
  Button,
  Drawer,
  type DrawerBodyProps,
  type DrawerCloseButtonProps,
  type DrawerContentProps,
  type DrawerFooterProps,
  type DrawerHeaderProps,
  type DrawerOverlayProps,
  type DrawerRootProps,
  type DrawerTitleProps,
  TextInput,
} from "@osechi/core";
import { createSignal } from "solid-js";
import { opener } from "#/modal-plays.ts";

type DrawerSceneProps = {
  readonly root?: Partial<DrawerRootProps>;
  readonly overlay?: DrawerOverlayProps;
  readonly content?: DrawerContentProps;
  readonly header?: DrawerHeaderProps;
  readonly title?: DrawerTitleProps;
  readonly closeButton?: DrawerCloseButtonProps;
  readonly body?: DrawerBodyProps;
  readonly footer?: DrawerFooterProps;
};

export function DrawerScene(props: DrawerSceneProps) {
  const [opened, setOpened] = createSignal(() => props.root?.opened ?? false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>{opener}</Button>
      <Drawer.Root
        {...props.root}
        opened={opened()}
        onClose={() => {
          props.root?.onClose?.();
          setOpened(false);
        }}
      >
        <Drawer.Overlay {...props.overlay} />
        <Drawer.Content {...props.content}>
          <Drawer.Header {...props.header}>
            <Drawer.Title {...props.title}>Settings</Drawer.Title>
            <Drawer.CloseButton {...props.closeButton} />
          </Drawer.Header>
          <Drawer.Body {...props.body}>
            <TextInput aria-label="Name" />
          </Drawer.Body>
          <Drawer.Footer {...props.footer}>
            {props.footer?.children ?? <Button size="sm">Save</Button>}
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
