import { Stack, Text } from "@osechi/core";
import { createPageLeave } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function PageLeaveExample() {
  const [times, setTimes] = createSignal(0);
  createPageLeave(() => setTimes((count) => count + 1));

  return (
    <Stack gap="sm">
      <Text>Move the pointer out of the page, to the address bar for example.</Text>
      <Readout label="Times the pointer left" value={times()} />
    </Stack>
  );
}
