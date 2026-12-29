import { Box, FloatingIndicator, type FloatingIndicatorProps, Group } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: FloatingIndicatorProps) {
  const [parent, setParent] = createSignal<HTMLElement>();
  const [target, setTarget] = createSignal<HTMLElement>();
  return (
    <Group ref={setParent} pos="relative" bg="var(--osechi-color-fill)" bdrs="md">
      <FloatingIndicator {...props} target={target()} parent={parent()} />
      <Box pos="relative" px="md" py="xs" style={{ "z-index": 1 }}>
        Day
      </Box>
      <Box ref={setTarget} pos="relative" px="md" py="xs" style={{ "z-index": 1 }}>
        Week
      </Box>
    </Group>
  );
}
