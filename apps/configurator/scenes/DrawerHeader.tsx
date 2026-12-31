import { Button, Drawer, type DrawerHeaderProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: DrawerHeaderProps) {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>Open settings</Button>
      <Drawer.Root opened={opened()} onClose={() => setOpened(false)} keepMounted>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header {...props}>
            <Drawer.Title>Settings</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Settings body</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
