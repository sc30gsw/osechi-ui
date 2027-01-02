import { Button, Menu, type MenuRadioGroupProps } from "@osechi/core";

export function Demo(props: MenuRadioGroupProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>View</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.RadioGroup {...props}>
          <Menu.RadioItem value="small">Small</Menu.RadioItem>
          <Menu.RadioItem value="large">Large</Menu.RadioItem>
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
