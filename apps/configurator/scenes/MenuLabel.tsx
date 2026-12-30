import { Button, Menu, type MenuLabelProps } from "@osechi/core";

export function Demo(props: MenuLabelProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>Edit the file</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label {...props}>File</Menu.Label>
        <Menu.Item>Rename</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
