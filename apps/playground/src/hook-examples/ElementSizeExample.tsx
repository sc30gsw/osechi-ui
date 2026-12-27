import { Button, Checkbox, Group, Paper, Stack } from "@osechi/core";
import { createElementSize } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const widths = [240, 320] as const;

export function ElementSizeExample() {
  const [wide, setWide] = createSignal(false);
  const [withPadding, setWithPadding] = createSignal(false);
  const { ref, width, height } = createElementSize(() => ({
    box: withPadding() ? "border-box" : "content-box",
  }));

  return (
    <Stack gap="sm">
      <Checkbox
        label="Count padding and border too"
        checked={withPadding()}
        onChange={(event) => setWithPadding(event.currentTarget.checked)}
      />
      <Group>
        <Button onClick={() => setWide((current) => !current)}>
          {wide() ? "Make it narrower" : "Make it wider"}
        </Button>
      </Group>
      <Paper
        ref={ref}
        w={widths[wide() ? 1 : 0]}
        h={120}
        p={20}
        maw="100%"
        withBorder
        style={{ resize: "both", overflow: "hidden" }}
      >
        Drag my corner
      </Paper>
      <Readout label="Width" value={Math.round(width())} />
      <Readout label="Height" value={Math.round(height())} />
    </Stack>
  );
}
