import { Button, Popover, type PopoverProps } from "@osechi/core";

export function Demo(props: PopoverProps) {
  return (
    <Popover {...props}>
      <Popover.Target>
        <Button>Show details</Button>
      </Popover.Target>
      <Popover.Dropdown>Ships in two days</Popover.Dropdown>
    </Popover>
  );
}
