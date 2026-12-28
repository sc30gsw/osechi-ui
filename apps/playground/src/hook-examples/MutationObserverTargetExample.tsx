import { Button, Checkbox, Group, Stack } from "@osechi/core";
import { createMutationObserverTarget } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const isOn = (lamp: Node) => lamp instanceof Element && lamp.ariaPressed === "true";

function Lamp(props: { room: string; ref: (lamp: HTMLElement) => void }) {
  const [on, setOn] = createSignal(false);
  return (
    <Button
      ref={props.ref}
      variant="default"
      aria-pressed={on() ? "true" : "false"}
      onClick={() => setOn((current) => !current)}
    >
      Lamp in the {props.room}
    </Button>
  );
}

export function MutationObserverTargetExample() {
  const [hall, setHall] = createSignal<HTMLElement>();
  const [kitchen, setKitchen] = createSignal<HTMLElement>();
  const [watchesKitchen, setWatchesKitchen] = createSignal(false);
  const [last, setLast] = createSignal("none");
  createMutationObserverTarget(
    (records) =>
      setLast(
        records
          .map(({ target }) => `${target.textContent} is ${isOn(target) ? "on" : "off"}`)
          .join(", "),
      ),
    { attributeFilter: ["aria-pressed"] },
    () => (watchesKitchen() ? kitchen() : hall()),
  );

  return (
    <Stack gap="sm">
      <Checkbox
        label="Watch the kitchen, not the hall"
        checked={watchesKitchen()}
        onChange={(event) => setWatchesKitchen(event.currentTarget.checked)}
      />
      <Group>
        <Lamp room="hall" ref={setHall} />
        <Lamp room="kitchen" ref={setKitchen} />
      </Group>
      <Readout label="Last change seen" value={last()} />
    </Stack>
  );
}
