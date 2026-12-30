import { Box, Tooltip, type TooltipFloatingProps } from "@osechi/core";

export function Demo(props: TooltipFloatingProps) {
  return (
    <Tooltip.Floating {...props}>
      <Box p="xl">Move the pointer here</Box>
    </Tooltip.Floating>
  );
}
