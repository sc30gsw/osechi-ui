import { Box, LoadingOverlay, type LoadingOverlayProps } from "@osechi/core";

export function Demo(props: LoadingOverlayProps) {
  return (
    <Box pos="relative" h={160} w="100%" p="md">
      Your profile
      <LoadingOverlay {...props} />
    </Box>
  );
}
