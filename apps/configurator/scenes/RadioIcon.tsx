import { Box, RadioIcon, type RadioIconProps } from "@osechi/core";

export function Demo(props: RadioIconProps) {
  return (
    <Box w={32} h={32}>
      <RadioIcon {...props} />
    </Box>
  );
}
