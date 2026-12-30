import { Button, Menu, type MenuTargetProps } from "@osechi/core";

export function Demo(props: MenuTargetProps) {
  return (
    <Menu>
      <Menu.Target {...props}>
        <Button>Edit the file</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item>Rename</Menu.Item>
        <Menu.Item>Duplicate</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
