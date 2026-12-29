import { Button, Menu, type MenuProps } from "@osechi/core";

export function Demo(props: MenuProps) {
  return (
    <Menu {...props}>
      <Menu.Target>
        <Button>Edit the file</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>File</Menu.Label>
        <Menu.Item>Rename</Menu.Item>
        <Menu.Item>Duplicate</Menu.Item>
        <Menu.Divider />
        <Menu.Item color="red">Delete</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
