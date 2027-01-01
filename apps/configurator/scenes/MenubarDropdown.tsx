import { Menu, Menubar, type MenubarDropdownProps } from "@osechi/core";

export function Demo(props: MenubarDropdownProps) {
  return (
    <Menubar aria-label="Document" defaultOpenIndex={0}>
      <Menubar.Menu>
        <Menubar.Target>Insert</Menubar.Target>
        <Menubar.Dropdown {...props}>
          <Menu.Item>Picture</Menu.Item>
          <Menu.Item>Table</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Menubar.Menu>
        <Menubar.Target>Format</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Bold</Menu.Item>
          <Menu.Item>Italic</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
    </Menubar>
  );
}
