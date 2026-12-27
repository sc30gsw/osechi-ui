import { Button, Checkbox, Group, Stack } from "@osechi/core";
import { createUncontrolled } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

type StarsProps = {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number, by: string) => void;
};

function Stars(props: StarsProps) {
  const [stars, setStars, controlled] = createUncontrolled<number, [by: string]>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: 0,
    onChange: (next, by) => props.onChange?.(next, by),
  });

  return (
    <Stack gap="sm">
      <Group>
        <For each={[1, 2, 3]}>
          {(count) => (
            <Button
              variant="default"
              aria-pressed={stars() === count ? "true" : "false"}
              onClick={() => setStars(count, "a star")}
            >
              {count} of 3
            </Button>
          )}
        </For>
        <Button variant="default" onClick={() => setStars(0, "the clear button")}>
          Clear
        </Button>
      </Group>
      <Readout label="Stars" value={stars()} />
      <Readout label="Held by" value={controlled() ? "the app" : "the component"} />
    </Stack>
  );
}

export function UncontrolledExample() {
  const [appHolds, setAppHolds] = createSignal(false);
  const [held, setHeld] = createSignal(1);
  const [last, setLast] = createSignal("none");

  return (
    <Stack gap="sm">
      <Checkbox
        label="The app holds the stars"
        checked={appHolds()}
        onChange={(event) => setAppHolds(event.currentTarget.checked)}
      />
      <Stars
        value={appHolds() ? held() : undefined}
        defaultValue={2}
        onChange={(next, by) => {
          setHeld(next);
          setLast(`${next}, by ${by}`);
        }}
      />
      <Readout label="Last request" value={last()} />
    </Stack>
  );
}
