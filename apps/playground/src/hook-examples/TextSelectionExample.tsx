import { Stack, Text } from "@osechi/core";
import { createTextSelection } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function TextSelectionExample() {
  const selection = createTextSelection();

  return (
    <Stack gap="sm">
      <Text>Select a part of this sentence.</Text>
      <Readout label="Selected text" value={selection()?.toString() ?? ""} />
    </Stack>
  );
}
