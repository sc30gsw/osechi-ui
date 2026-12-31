import { Box, Checkbox, Paper, Stack } from "@osechi/core";
import { createSignal, type ParentProps, Show } from "solid-js";

export function LongPage(props: ParentProps) {
  const [long, setLong] = createSignal(false);

  return (
    <Stack gap="sm">
      <Checkbox
        label="Make the page longer"
        checked={long()}
        onChange={(event) => setLong(event.currentTarget.checked)}
      />
      <Paper p="md" withBorder pos="sticky" top={72}>
        <Stack gap="sm">{props.children}</Stack>
      </Paper>
      <Show when={long()}>
        <Box h={2400} />
      </Show>
    </Stack>
  );
}
