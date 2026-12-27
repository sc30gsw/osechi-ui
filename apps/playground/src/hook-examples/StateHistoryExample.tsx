import { Button, Group, Stack } from "@osechi/core";
import { createStateHistory } from "@osechi/primitives";
import { For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

const seasons = ["Spring", "Summer", "Autumn"];

export function StateHistoryExample() {
  const [season, { set, back, forward, reset }, { history, current }] =
    createStateHistory("Winter");

  return (
    <Stack gap="sm">
      <Group>
        <For each={seasons}>{(name) => <Button onClick={() => set(name)}>{name}</Button>}</For>
      </Group>
      <Group>
        <Button variant="default" disabled={current() === 0} onClick={() => back()}>
          Back
        </Button>
        <Button variant="default" disabled={current() === 0} onClick={() => back(2)}>
          Back two
        </Button>
        <Button
          variant="default"
          disabled={current() === history().length - 1}
          onClick={() => forward()}
        >
          Forward
        </Button>
        <Button variant="default" onClick={reset}>
          Forget the history
        </Button>
      </Group>
      <Readout label="Season" value={season()} />
      <Readout label="History" value={history().join(", ")} />
      <Readout label="Place in the history" value={current() + 1} />
    </Stack>
  );
}
