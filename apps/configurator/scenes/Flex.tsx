import { Box, Flex, type FlexProps } from "@osechi/core";

export function Demo(props: FlexProps) {
  return (
    <Flex {...props}>
      <Box>First</Box>
      <Box>Second</Box>
      <Box>Third</Box>
    </Flex>
  );
}
