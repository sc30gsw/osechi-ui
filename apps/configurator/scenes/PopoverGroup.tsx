import { Button, Popover, type PopoverGroupProps } from "@osechi/core";

export function Demo(props: PopoverGroupProps) {
  return (
    <Popover.Group {...props}>
      <Popover closeOnClickOutside={false}>
        <Popover.Target>
          <Button>Font</Button>
        </Popover.Target>
        <Popover.Dropdown>Serif or sans serif</Popover.Dropdown>
      </Popover>
      <Popover closeOnClickOutside={false}>
        <Popover.Target>
          <Button>Colour</Button>
        </Popover.Target>
        <Popover.Dropdown>Black or red</Popover.Dropdown>
      </Popover>
    </Popover.Group>
  );
}
