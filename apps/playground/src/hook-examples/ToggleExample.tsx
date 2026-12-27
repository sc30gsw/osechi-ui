import { Button, Group, Stack } from "@osechi/core";
import { createToggle } from "@osechi/primitives";
import { Readout } from "#/src/form-examples/Readout.tsx";

export function ToggleExample() {
  const [size, nextSize] = createToggle(["Small", "Medium", "Large"]);
  const [muted, toggleMuted] = createToggle();

  return (
    <Stack gap="sm">
      <Group>
        <Button onClick={() => nextSize()}>Next size</Button>
        <Button variant="default" onClick={() => nextSize("Large")}>
          Choose Large
        </Button>
      </Group>
      <Readout label="Size" value={size()} />
      <Group>
        <Button aria-pressed={muted() ? "true" : "false"} onClick={() => toggleMuted()}>
          Mute
        </Button>
      </Group>
      <Readout label="Muted" value={muted()} />
    </Stack>
  );
}
