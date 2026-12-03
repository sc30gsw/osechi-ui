import { Box, SolixProvider, type SolixProviderProps } from "@solix/core";

export function Demo(props: SolixProviderProps) {
  let root: HTMLDivElement | undefined;
  return (
    <div ref={(element) => (root = element)} data-solix-provider-demo="">
      <SolixProvider {...props} getRootElement={() => root}>
        <Box p="md" bg="surface" c="text">
          Inside the provider
        </Box>
      </SolixProvider>
    </div>
  );
}
