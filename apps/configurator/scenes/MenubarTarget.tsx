import { Menu, Menubar, type MenubarTargetProps } from "@osechi/core";

export function Demo(props: MenubarTargetProps) {
  return (
    <Menubar aria-label="Document">
      <Menubar.Menu>
        <Menubar.Target {...props}>Share</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Copy link</Menu.Item>
          <Menu.Item>Send by mail</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Menubar.Menu>
        <Menubar.Target>Help</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Shortcuts</Menu.Item>
          <Menu.Item>About</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
    </Menubar>
  );
}
