import { Menu, Menubar, type MenubarTargetProps } from "@osechi/core";

export function Demo(props: MenubarTargetProps) {
  return (
    <Menubar aria-label="Document">
      <Menubar.Menu>
        <Menubar.Target {...props}>File</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>New</Menu.Item>
          <Menu.Item>Open</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Menubar.Menu>
        <Menubar.Target>Edit</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Undo</Menu.Item>
          <Menu.Item>Redo</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
    </Menubar>
  );
}
