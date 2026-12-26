import { Box, CheckIcon, type CheckIconProps } from "@osechi/core";

export function Demo(props: CheckIconProps) {
  return (
    <Box w={64} h={64}>
      <CheckIcon {...props} />
    </Box>
  );
}
