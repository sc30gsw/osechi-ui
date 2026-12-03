import { Box, SimpleGrid, type SimpleGridProps } from "@solix/core";

export function Demo(props: SimpleGridProps) {
  return (
    <SimpleGrid {...props}>
      <Box>One</Box>
      <Box>Two</Box>
      <Box>Three</Box>
      <Box>Four</Box>
    </SimpleGrid>
  );
}
