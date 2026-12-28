import { Button, Popover, type PopoverTargetProps } from "@osechi/core";

export function Demo(props: PopoverTargetProps) {
  return (
    <Popover>
      <Popover.Target {...props}>
        <Button>Show details</Button>
      </Popover.Target>
      <Popover.Dropdown>Ships in two days</Popover.Dropdown>
    </Popover>
  );
}
