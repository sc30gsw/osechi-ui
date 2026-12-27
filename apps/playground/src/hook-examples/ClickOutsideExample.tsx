import { Button, Checkbox, Group, Paper, Stack } from "@osechi/core";
import { createClickOutside, createDisclosure } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function ClickOutsideExample() {
  const [opened, { toggle, close }] = createDisclosure();
  const [leavesOnFocus, setLeavesOnFocus] = createSignal(false);
  const [listens, setListens] = createSignal(true);
  const [button, setButton] = createSignal<HTMLElement>();
  const [menu, setMenu] = createSignal<HTMLElement>();
  createClickOutside<"pointerup" | "mousedown" | "focusin">(
    close,
    () => (leavesOnFocus() ? ["mousedown", "focusin"] : null),
    () => [button(), menu()],
    () => opened() && listens(),
  );

  return (
    <Stack gap="sm">
      <Checkbox
        label="Close when focus leaves too"
        checked={leavesOnFocus()}
        onChange={(event) => setLeavesOnFocus(event.currentTarget.checked)}
      />
      <Checkbox
        label="Listen outside"
        checked={listens()}
        onChange={(event) => setListens(event.currentTarget.checked)}
      />
      <Group>
        <Button ref={setButton} aria-expanded={opened() ? "true" : "false"} onClick={toggle}>
          Sort by
        </Button>
      </Group>
      <Show when={opened()}>
        <Paper ref={setMenu} role="group" aria-label="Order" p="md" withBorder>
          <Group>
            <Button variant="default">Name</Button>
            <Button variant="default">Date</Button>
          </Group>
        </Paper>
      </Show>
      <Group>
        <Button variant="default">A button outside</Button>
      </Group>
      <iframe
        title="A page in a frame"
        srcdoc="<p>A page in a frame. A press here is outside too.</p>"
        style={{ width: "100%", height: "72px", border: "1px solid currentColor" }}
      />
      <Readout label="Order" value={opened() ? "open" : "closed"} />
    </Stack>
  );
}
