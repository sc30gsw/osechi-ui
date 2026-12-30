import { Stack, Text } from "@osechi/core";
import { createDocumentVisibility, createPrevious } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function DocumentVisibilityExample() {
  const visibility = createDocumentVisibility();
  const previous = createPrevious(visibility);

  return (
    <Stack gap="sm">
      <Text>Go to another tab, then come back.</Text>
      <Readout label="This page" value={visibility()} />
      <Readout label="Before the last change" value={previous() ?? "no change yet"} />
    </Stack>
  );
}
