import { Box, Stack, type StackProps } from "@osechi/core";

export function Demo(props: StackProps) {
  return (
    <Stack {...props}>
      <Box>First</Box>
      <Box>Second</Box>
      <Box>Third</Box>
    </Stack>
  );
}
