import { Drawer, type DrawerRootProps } from "@osechi/core";

export function Demo(props: DrawerRootProps) {
  return (
    <Drawer.Root {...props}>
      <Drawer.Overlay />
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Settings</Drawer.Title>
          <Drawer.CloseButton />
        </Drawer.Header>
        <Drawer.Body>Settings body</Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}
