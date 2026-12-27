import { Box, Checkbox, Paper, Stack } from "@osechi/core";
import { createIntersection } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const everyFivePercent = Array.from({ length: 21 }, (_, step) => step / 20);

export function IntersectionExample() {
  const [early, setEarly] = createSignal(false);
  const [list, setList] = createSignal<HTMLElement>();
  const { ref, entry } = createIntersection(() => ({
    root: list(),
    rootMargin: early() ? "0px 0px 100px 0px" : "0px",
    threshold: everyFivePercent,
  }));

  return (
    <Stack gap="sm">
      <Checkbox
        label="Look 100 pixels ahead"
        checked={early()}
        onChange={(event) => setEarly(event.currentTarget.checked)}
      />
      <Box
        ref={setList}
        h={160}
        role="region"
        aria-label="List to scroll"
        tabindex={0}
        style={{ overflow: "auto" }}
      >
        <Box h={240}>Scroll down to the photo.</Box>
        <Paper ref={ref} h={100} p="md" withBorder>
          Photo
        </Paper>
      </Box>
      <Readout label="Photo" value={entry()?.isIntersecting ? "in reach" : "out of reach"} />
      <Readout
        label="Percent in reach"
        value={Math.round((entry()?.intersectionRatio ?? 0) * 100)}
      />
    </Stack>
  );
}
