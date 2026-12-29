import { Button, Menu, type MenuCheckboxGroupProps } from "@osechi/core";

export function Demo(props: MenuCheckboxGroupProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>View</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.CheckboxGroup {...props}>
          <Menu.CheckboxItem value="name">Name</Menu.CheckboxItem>
          <Menu.CheckboxItem value="size">Size</Menu.CheckboxItem>
        </Menu.CheckboxGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
