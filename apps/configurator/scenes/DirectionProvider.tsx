import { Box, DirectionProvider, type DirectionProviderProps } from "@osechi/core";

export function Demo(props: DirectionProviderProps) {
  return (
    <DirectionProvider {...props}>
      <Box p="md">Inside the provider</Box>
    </DirectionProvider>
  );
}
