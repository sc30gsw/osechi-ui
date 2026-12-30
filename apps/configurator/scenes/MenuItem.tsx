import { Button, Menu, type MenuItemProps } from "@osechi/core";

export function Demo(props: MenuItemProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>Edit the file</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item {...props}>Rename</Menu.Item>
        <Menu.Item>Duplicate</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
