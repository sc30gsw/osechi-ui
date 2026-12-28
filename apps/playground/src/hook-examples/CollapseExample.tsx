import { Button, Checkbox, Group, Paper, Stack } from "@osechi/core";
import { createCollapse, createDisclosure } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function CollapseExample() {
  const [opened, { toggle }] = createDisclosure();
  const [slow, setSlow] = createSignal(false);
  const [finished, setFinished] = createSignal(0);
  const { state, getCollapseProps } = createCollapse({
    expanded: opened,
    transitionDuration: () => (slow() ? 1500 : undefined),
    transitionTimingFunction: "ease-in-out",
    onTransitionEnd: () => setFinished((count) => count + 1),
  });

  return (
    <Stack gap="sm">
      <Checkbox
        label="Move slowly"
        checked={slow()}
        onChange={(event) => setSlow(event.currentTarget.checked)}
      />
      <Group>
        <Button aria-expanded={opened() ? "true" : "false"} onClick={toggle}>
          Opening hours
        </Button>
      </Group>
      <div data-testid="collapse-panel" {...getCollapseProps()}>
        <Paper p="md" withBorder>
          Open on weekdays, 9:00 to 18:00. Closed for the first three days of January.
        </Paper>
      </div>
      <Readout label="State" value={state()} />
      <Readout label="Finished moves" value={finished()} />
    </Stack>
  );
}
