import { Box, Paper, Stack } from "@osechi/core";
import { createInViewport } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function InViewportExample() {
  const { ref, inViewport } = createInViewport();

  return (
    <Stack gap="sm">
      <Box
        h={160}
        role="region"
        aria-label="Menu to scroll"
        tabindex={0}
        style={{ overflow: "auto" }}
      >
        <Box h={240}>Scroll down to the dessert.</Box>
        <Paper ref={ref} p="md" withBorder>
          Dessert
        </Paper>
      </Box>
      <Readout label="Dessert" value={inViewport() ? "in view" : "out of view"} />
    </Stack>
  );
}
