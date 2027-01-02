import { Box, Dialog, type DialogProps } from "@osechi/core";

export function Demo(props: DialogProps) {
  return (
    <Box h={240} w="100%" p="md" style={{ contain: "paint" }}>
      Your orders
      <Dialog {...props}>Get a letter when a new tea comes in.</Dialog>
    </Box>
  );
}
