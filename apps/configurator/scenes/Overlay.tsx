import { Box, Overlay, type OverlayProps } from "@osechi/core";

export function Demo(props: OverlayProps) {
  return (
    <Box pos="relative" h={160} w="100%">
      <Overlay {...props} />
    </Box>
  );
}
