import { Button, Tooltip, type TooltipProps } from "@osechi/core";

export function Demo(props: TooltipProps) {
  return (
    <Tooltip {...props}>
      <Button>Save</Button>
    </Tooltip>
  );
}
