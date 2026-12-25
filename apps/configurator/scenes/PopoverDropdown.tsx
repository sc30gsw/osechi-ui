import { Button, Popover, type PopoverDropdownProps } from "@osechi/core";

export function Demo(props: PopoverDropdownProps) {
  return (
    <Popover keepMounted withArrow>
      <Popover.Target>
        <Button>Show details</Button>
      </Popover.Target>
      <Popover.Dropdown {...props}>Ships in two days</Popover.Dropdown>
    </Popover>
  );
}
