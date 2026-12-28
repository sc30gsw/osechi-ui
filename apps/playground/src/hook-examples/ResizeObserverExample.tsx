import { Button, Group, Paper, Stack } from "@osechi/core";
import { createResizeObserver } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function ResizeObserverExample() {
  const [padding, setPadding] = createSignal(10);
  const [ref, rect] = createResizeObserver();

  return (
    <Stack gap="sm">
      <Group>
        <Button onClick={() => setPadding((current) => (current === 10 ? 30 : 10))}>
          Change the padding
        </Button>
      </Group>
      <Paper ref={ref} w={240} h={120} p={padding()} style={{ resize: "both", overflow: "hidden" }}>
        Drag my corner
      </Paper>
      <Readout label="Left and top" value={`${rect().x}, ${rect().y}`} />
      <Readout
        label="Width and height"
        value={`${Math.round(rect().width)}, ${Math.round(rect().height)}`}
      />
    </Stack>
  );
}
