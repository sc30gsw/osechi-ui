import { Menu, Menubar, type MenubarMenuProps } from "@osechi/core";

export function Demo(props: MenubarMenuProps) {
  return (
    <Menubar aria-label="Document">
      <Menubar.Menu {...props}>
        <Menubar.Target>Window</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Minimize</Menu.Item>
          <Menu.Item>Full screen</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Menubar.Menu>
        <Menubar.Target>Go</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Back</Menu.Item>
          <Menu.Item>Forward</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
    </Menubar>
  );
}
