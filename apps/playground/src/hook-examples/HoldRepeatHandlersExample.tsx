import { Button, Checkbox, Group, Stack, TextInput } from "@osechi/core";
import { createHoldRepeatHandlers, type HoldRepeatHandlersOptions } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function HoldRepeatHandlersExample() {
  const [quantity, setQuantity] = createSignal(1);
  const [repeats, setRepeats] = createSignal(true);
  const [holds, setHolds] = createSignal(0);
  const options: HoldRepeatHandlersOptions = {
    delay: 400,
    interval: (count) => (repeats() ? Math.max(200 - count * 10, 30) : undefined),
    events: ["pointer", "keyboard"],
    keys: ["Enter", " "],
    preventDefault: false,
    onStop: () => setHolds((count) => count + 1),
  };
  const fewer = createHoldRepeatHandlers<HTMLButtonElement>(
    () => setQuantity((count) => Math.max(count - 1, 0)),
    options,
  );
  const more = createHoldRepeatHandlers<HTMLButtonElement>(
    () => setQuantity((count) => count + 1),
    options,
  );

  return (
    <Stack gap="sm">
      <Checkbox
        label="Repeat while a button is held"
        checked={repeats()}
        onChange={(event) => setRepeats(event.currentTarget.checked)}
      />
      <Group align="flex-end">
        <Button ref={fewer.ref} variant="default" style={{ "touch-action": "manipulation" }}>
          One fewer
        </Button>
        <TextInput
          label="Quantity"
          type="number"
          min="0"
          value={String(quantity())}
          onInput={(event) => setQuantity(Math.max(event.currentTarget.valueAsNumber || 0, 0))}
        />
        <Button ref={more.ref} variant="default" style={{ "touch-action": "manipulation" }}>
          One more
        </Button>
      </Group>
      <Readout label="Holds that ended" value={holds()} />
    </Stack>
  );
}
