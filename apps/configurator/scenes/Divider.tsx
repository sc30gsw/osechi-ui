import { Box, Divider, type DividerProps } from "@osechi/core";

export function Demo(props: DividerProps) {
  return (
    <Box display={props.orientation === "vertical" ? "flex" : "block"} w="100%">
      <Box p="xs">First</Box>
      <Divider {...props} />
      <Box p="xs">Second</Box>
    </Box>
  );
}
