import { Button, Checkbox, Group, Paper, Stack, TextInput } from "@osechi/core";
import { createDisclosure, createFocusTrap } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function FocusTrapExample() {
  const [trapping, { open, close }] = createDisclosure();
  const [startsAtCity, setStartsAtCity] = createSignal(false);
  const trap = createFocusTrap(trapping);

  return (
    <Stack gap="sm">
      <Checkbox
        label="Start at City"
        checked={startsAtCity()}
        onChange={(event) => setStartsAtCity(event.currentTarget.checked)}
      />
      <Group>
        <Button disabled={trapping()} onClick={open}>
          Keep Tab in the form
        </Button>
      </Group>
      <Paper ref={trap} role="group" aria-label="Address" p="md" withBorder>
        <Stack gap="sm">
          <TextInput label="Street" />
          <TextInput label="City" data-autofocus={startsAtCity() ? "" : undefined} />
          <Group>
            <Button variant="default" onClick={close}>
              Let Tab go
            </Button>
          </Group>
        </Stack>
      </Paper>
      <Readout label="Tab stays in the form" value={trapping()} />
    </Stack>
  );
}
