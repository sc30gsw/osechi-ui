import { Box, Overlay, type OverlayProps } from "@osechi/core";

export function Demo(props: OverlayProps) {
  return (
    <Box pos="relative" h={160} w="100%" style={{ contain: "paint" }}>
      <Overlay {...props}>
        <Box bg="black" c="white" p="xs">
          Over the box
        </Box>
      </Overlay>
    </Box>
  );
}
