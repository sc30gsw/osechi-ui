import { Button, Group, Stack } from "@osechi/core";
import { createWindowEvent } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function WindowEventExample() {
  const [type, setType] = createSignal<"keydown" | "pointerdown">("keydown");
  const [last, setLast] = createSignal("none");
  createWindowEvent(type, (event) =>
    setLast(
      event instanceof KeyboardEvent
        ? `key ${event.key === " " ? "Space" : event.key}`
        : `press of a ${event.pointerType}`,
    ),
  );

  return (
    <Stack gap="sm">
      <Group>
        <Button
          variant="default"
          aria-pressed={type() === "keydown" ? "true" : "false"}
          onClick={() => setType("keydown")}
        >
          Listen to keys
        </Button>
        <Button
          variant="default"
          aria-pressed={type() === "pointerdown" ? "true" : "false"}
          onClick={() => setType("pointerdown")}
        >
          Listen to presses
        </Button>
      </Group>
      <Readout label="Last event" value={last()} />
    </Stack>
  );
}
