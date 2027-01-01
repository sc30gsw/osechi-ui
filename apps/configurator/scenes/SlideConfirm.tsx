import { SlideConfirm, type SlideConfirmProps } from "@osechi/animated";
import { Group, Text } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: SlideConfirmProps) {
  const [paid, setPaid] = createSignal(0);
  return (
    <Group>
      <SlideConfirm {...props} onConfirm={() => setPaid((count) => count + 1)} />
      <Text>Paid {paid()} times</Text>
    </Group>
  );
}
