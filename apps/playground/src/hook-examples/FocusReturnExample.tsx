import { Button, Checkbox, Group, Paper, Stack, Text, TextInput } from "@osechi/core";
import { createDisclosure, createFocusReturn, createFocusTrap } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";

export function FocusReturnExample() {
  const [opened, { open, close }] = createDisclosure();
  const [returns, setReturns] = createSignal(true);
  const [surface, setSurface] = createSignal<HTMLElement>();
  const trap = createFocusTrap(opened);
  const returnFocus = createFocusReturn({ opened, shouldReturnFocus: returns, surface });

  return (
    <Stack gap="sm">
      <Text>Open a note with the keyboard: Safari gives a clicked button no focus.</Text>
      <Checkbox
        label="Give focus back on close"
        checked={returns()}
        onChange={(event) => setReturns(event.currentTarget.checked)}
      />
      <Group>
        <Button onClick={open}>Write a note</Button>
        <Button onClick={open}>Write another note</Button>
        <Button variant="default" onClick={returnFocus}>
          Go to the button that opened it
        </Button>
      </Group>
      <Show when={opened()}>
        <Paper
          ref={[setSurface, trap]}
          role="dialog"
          aria-label="Note"
          p="md"
          withBorder
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          <Stack gap="sm">
            <TextInput label="Text" />
            <Group>
              <Button onClick={close}>Close the note</Button>
            </Group>
          </Stack>
        </Paper>
      </Show>
    </Stack>
  );
}
