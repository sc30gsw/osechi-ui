import { Box, createDirection, DirectionProvider, type DirectionProviderProps } from "@osechi/core";

function Shown() {
  const { dir } = createDirection();
  return <output aria-label="Direction">{dir()}</output>;
}

export function Demo(props: DirectionProviderProps) {
  return (
    <DirectionProvider {...props}>
      <Box p="md">Inside the provider</Box>
      <Shown />
    </DirectionProvider>
  );
}
