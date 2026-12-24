import { Box, CloseIcon, type CloseIconProps } from "@osechi/core";

export function Demo(props: CloseIconProps) {
  return (
    <Box w={64} h={64}>
      <CloseIcon {...props} />
    </Box>
  );
}
