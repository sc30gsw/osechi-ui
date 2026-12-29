import { Button, ComboboxPopover, type ComboboxPopoverProps } from "@osechi/core";

export function Demo(props: ComboboxPopoverProps) {
  return (
    <ComboboxPopover {...props}>
      <ComboboxPopover.Target>
        <Button variant="outline">Add a label</Button>
      </ComboboxPopover.Target>
    </ComboboxPopover>
  );
}
