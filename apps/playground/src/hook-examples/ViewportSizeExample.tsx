import { Stack, Text } from "@osechi/core";
import { createViewportSize } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function ViewportSizeExample() {
  const { width, height } = createViewportSize();

  return (
    <Stack gap="sm">
      <Text>Change the size of the window.</Text>
      <Readout label="Width" value={width()} />
      <Readout label="Height" value={height()} />
    </Stack>
  );
}
