import { Button, Menu, type MenuDropdownProps } from "@osechi/core";

export function Demo(props: MenuDropdownProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>Edit the file</Button>
      </Menu.Target>
      <Menu.Dropdown {...props}>
        <Menu.Item>Rename</Menu.Item>
        <Menu.Item>Duplicate</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
