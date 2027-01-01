import { Button, ComboboxPopover, type ComboboxPopoverTargetProps } from "@osechi/core";

export function Demo(props: ComboboxPopoverTargetProps) {
  return (
    <ComboboxPopover aria-label="Fruit" data={["Lemon", "Yuzu"]}>
      <ComboboxPopover.Target {...props}>
        <Button variant="outline">Pick a fruit</Button>
      </ComboboxPopover.Target>
    </ComboboxPopover>
  );
}
