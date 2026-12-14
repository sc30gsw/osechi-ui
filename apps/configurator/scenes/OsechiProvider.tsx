import { Box, Button, OsechiProvider, type OsechiProviderProps } from "@osechi/core";

export function Demo(props: OsechiProviderProps) {
  let root: HTMLDivElement | undefined;
  return (
    <div ref={(element) => (root = element)} data-osechi-provider-demo="">
      <OsechiProvider {...props} getRootElement={() => root}>
        <Box p="md" bg="surface" c="text">
          Inside the provider
        </Box>
        <Button>A button inside the provider</Button>
      </OsechiProvider>
    </div>
  );
}
