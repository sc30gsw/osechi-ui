import { Button, Menu, type MenuDividerProps } from "@osechi/core";

export function Demo(props: MenuDividerProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>Edit the file</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item>Rename</Menu.Item>
        <Menu.Divider {...props} />
        <Menu.Item color="red">Delete</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
