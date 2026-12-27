import { Button, Drawer, type DrawerFooterProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: DrawerFooterProps) {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>Open settings</Button>
      <Drawer.Root opened={opened()} onClose={() => setOpened(false)} keepMounted>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Settings</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Settings body</Drawer.Body>
          <Drawer.Footer {...props} />
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
