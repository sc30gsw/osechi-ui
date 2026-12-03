import { Box, Flex, type FlexProps } from "@solix/core";

export function Demo(props: FlexProps) {
  return (
    <Flex {...props}>
      <Box>First</Box>
      <Box>Second</Box>
      <Box>Third</Box>
    </Flex>
  );
}
