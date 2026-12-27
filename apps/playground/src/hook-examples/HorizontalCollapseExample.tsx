import { Button, Checkbox, Group, Paper, Stack } from "@osechi/core";
import { createDisclosure, createHorizontalCollapse } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function HorizontalCollapseExample() {
  const [opened, { toggle }] = createDisclosure();
  const [keepsBox, setKeepsBox] = createSignal(false);
  const { state, getCollapseProps } = createHorizontalCollapse({
    expanded: opened,
    keepMounted: keepsBox,
  });

  return (
    <Stack gap="sm">
      <Checkbox
        label="Keep the closed panel's box"
        checked={keepsBox()}
        onChange={(event) => setKeepsBox(event.currentTarget.checked)}
      />
      <Group>
        <Button aria-expanded={opened() ? "true" : "false"} onClick={toggle}>
          Side panel
        </Button>
      </Group>
      <Group>
        <div data-testid="horizontal-collapse-panel" {...getCollapseProps()}>
          <Paper p="md" w={240} withBorder>
            This panel is 240 pixels wide.
          </Paper>
        </div>
      </Group>
      <Readout label="State" value={state()} />
    </Stack>
  );
}
