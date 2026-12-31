import { Button, Checkbox, Group, Stack } from "@osechi/core";
import { createHoldRepeat } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const full = 10;

export function HoldRepeatExample() {
  const [speedsUp, setSpeedsUp] = createSignal(true);
  const [filled, setFilled] = createSignal(0);
  const [said, setSaid] = createSignal("not started");
  const glass = { filled: 0 };
  const { start, stop } = createHoldRepeat(
    () => {
      glass.filled += 1;
      setFilled(glass.filled);
      if (glass.filled === full) stop();
    },
    {
      delay: 400,
      interval: (count) => (speedsUp() ? Math.max(300 - count * 40, 40) : 300),
      onStart: () => setSaid("filling"),
      onStop: () => setSaid("stopped"),
    },
  );

  return (
    <Stack gap="sm">
      <Checkbox
        label="Fill faster the longer it runs"
        checked={speedsUp()}
        onChange={(event) => setSpeedsUp(event.currentTarget.checked)}
      />
      <Group>
        <Button
          onClick={() => {
            glass.filled = 0;
            start();
          }}
        >
          Fill the glass
        </Button>
        <Button variant="default" onClick={stop}>
          Stop
        </Button>
      </Group>
      <Readout label="Filled, full at 10" value={filled()} />
      <Readout label="The tap" value={said()} />
    </Stack>
  );
}
