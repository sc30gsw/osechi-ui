import { Button, Checkbox, Group, Stack, TextInput } from "@osechi/core";
import { createBroadcastChannel } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

function Tab(props: { name: string; room: string }) {
  const { supported, channel, data, post, close } = createBroadcastChannel<string>(
    () => props.room,
  );
  const [typed, setTyped] = createSignal("");

  return (
    <Stack gap="xs">
      <Group align="flex-end">
        <TextInput
          label={`Message from ${props.name}`}
          value={typed()}
          onInput={(event) => setTyped(event.currentTarget.value)}
        />
        <Button onClick={() => post(typed())}>Send from {props.name}</Button>
        <Button variant="default" onClick={close}>
          Close {props.name}
        </Button>
      </Group>
      <Show when={supported()} fallback={<p>This browser has no channel between tabs.</p>}>
        <Readout label={`Channel of ${props.name}`} value={channel()?.name ?? "closed"} />
        <Readout label={`Last message to ${props.name}`} value={data() ?? "none yet"} />
      </Show>
    </Stack>
  );
}

export function BroadcastChannelExample() {
  const [inKitchen, setInKitchen] = createSignal(false);

  return (
    <Stack gap="sm">
      <p>Open this page in a second tab too: what you send here arrives there.</p>
      <Checkbox
        label="Move Aya to the kitchen channel"
        checked={inKitchen()}
        onChange={(event) => setInKitchen(event.currentTarget.checked)}
      />
      <Tab name="Aya" room={inKitchen() ? "kitchen" : "dining room"} />
      <Tab name="Ren" room="dining room" />
    </Stack>
  );
}
