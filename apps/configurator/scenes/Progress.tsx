import { Box, Progress, type ProgressProps } from "@osechi/core";

export function Demo(props: ProgressProps) {
  return (
    <Box w="100%">
      <Progress {...props} />
    </Box>
  );
}
