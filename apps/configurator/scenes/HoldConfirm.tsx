import { HoldConfirm, type HoldConfirmProps } from "@osechi/animated";
import { Group, Text } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: HoldConfirmProps) {
  const [deleted, setDeleted] = createSignal(0);
  return (
    <Group>
      <HoldConfirm {...props} onConfirm={() => setDeleted((count) => count + 1)}>
        Delete project
      </HoldConfirm>
      <Text>Deleted {deleted()} times</Text>
    </Group>
  );
}
