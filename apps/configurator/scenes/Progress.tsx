import { Box, Progress, type ProgressProps } from "@osechi/core";

export function Demo(props: ProgressProps) {
  return (
    <Box display="grid" mih="10rem" w="100%">
      <Progress {...props} />
    </Box>
  );
}
