import { Button, Group, Stack } from "@osechi/core";
import { createCounter, createQueue } from "@osechi/primitives";
import { For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

export function QueueExample() {
  const [limit, { increment: raiseLimit }] = createCounter(2);
  const [next, { increment: countOne }] = createCounter(2);
  const { state, queue, add, update, cleanQueue } = createQueue({ initialValues: [1], limit });
  const send = () => {
    add(next());
    countOne();
  };

  return (
    <Stack gap="sm">
      <Group>
        <Button onClick={send}>Send a message</Button>
        <Button onClick={raiseLimit}>Show one more at a time</Button>
        <Button variant="default" onClick={cleanQueue}>
          Forget the waiting ones
        </Button>
        <Button variant="default" onClick={() => update(() => [])}>
          Forget them all
        </Button>
      </Group>
      <ul>
        <For each={state()}>
          {(message) => (
            <li>
              Message {message}{" "}
              <Button
                size="xs"
                variant="default"
                onClick={() => update((messages) => messages.filter((other) => other !== message))}
              >
                Close message {message}
              </Button>
            </li>
          )}
        </For>
      </ul>
      <Readout label="Shown" value={state().join(", ")} />
      <Readout label="Waiting" value={queue().join(", ")} />
    </Stack>
  );
}
