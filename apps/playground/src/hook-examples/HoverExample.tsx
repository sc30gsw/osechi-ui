import { Paper, Stack } from "@osechi/core";
import { createHover } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function HoverExample() {
  const { ref, hovered } = createHover();

  return (
    <Stack gap="sm">
      <Paper ref={ref} p="md" withBorder shadow={hovered() ? "md" : undefined}>
        Move the pointer over this card
      </Paper>
      <Readout label="Pointer over the card" value={hovered()} />
    </Stack>
  );
}
