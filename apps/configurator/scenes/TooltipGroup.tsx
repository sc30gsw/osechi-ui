import { Button, Tooltip, type TooltipGroupProps } from "@osechi/core";

export function Demo(props: TooltipGroupProps) {
  return (
    <Tooltip.Group {...props}>
      <Tooltip label="Bold text">
        <Button>Bold</Button>
      </Tooltip>
      <Tooltip label="Italic text">
        <Button>Italic</Button>
      </Tooltip>
    </Tooltip.Group>
  );
}
