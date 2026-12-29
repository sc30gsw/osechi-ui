import { Button, Menu, type MenuRadioItemProps } from "@osechi/core";

export function Demo(props: MenuRadioItemProps) {
  return (
    <Menu defaultOpened>
      <Menu.Target>
        <Button>View</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.RadioGroup defaultValue="small">
          <Menu.RadioItem {...props}>Large</Menu.RadioItem>
          <Menu.RadioItem value="small">Small</Menu.RadioItem>
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
