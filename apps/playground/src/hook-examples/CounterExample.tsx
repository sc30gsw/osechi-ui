import { Button, Checkbox, Group, Stack } from "@osechi/core";
import { createCounter } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

export function CounterExample() {
  const [inThrees, setInThrees] = createSignal(false);
  const [count, { increment, decrement, set, reset }] = createCounter(0, {
    min: 0,
    max: 10,
    step: () => (inThrees() ? 3 : 1),
  });

  return (
    <Stack gap="sm">
      <Checkbox
        label="Count in threes"
        checked={inThrees()}
        onChange={(event) => setInThrees(event.currentTarget.checked)}
      />
      <Group>
        <Button onClick={increment}>Increment</Button>
        <Button onClick={decrement}>Decrement</Button>
        <Button onClick={() => set(5)}>Set to 5</Button>
        <Button variant="default" onClick={reset}>
          Reset
        </Button>
      </Group>
      <Readout label="Count, from 0 to 10" value={count()} />
    </Stack>
  );
}
