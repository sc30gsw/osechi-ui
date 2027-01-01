import { SendButton } from "@osechi/animated";
import { Group, Text } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: Extract<Parameters<typeof SendButton>[0], { type?: "button" }>) {
  const [sent, setSent] = createSignal(0);
  return (
    <Group>
      <SendButton {...props} onSend={() => setSent((count) => count + 1)}>
        Send
      </SendButton>
      <Text>Sent {sent()} times</Text>
    </Group>
  );
}
