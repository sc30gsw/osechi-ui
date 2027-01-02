import { Button, Menu, type MenuCheckboxItemProps } from "@osechi/core";

export function Demo(props: MenuCheckboxItemProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>View</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.CheckboxItem {...props}>Show the grid</Menu.CheckboxItem>
        <Menu.CheckboxItem defaultChecked>Show the rulers</Menu.CheckboxItem>
      </Menu.Dropdown>
    </Menu>
  );
}
