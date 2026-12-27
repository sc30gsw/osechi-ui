import { Button, Group, Stack, Text } from "@osechi/core";
import { createMediaQuery } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const queries = {
  "Is the window wide?": "(min-width: 56.25em)",
  "Does the system prefer dark?": "(prefers-color-scheme: dark)",
  "Does the system want less motion?": "(prefers-reduced-motion: reduce)",
} as const;

export function MediaQueryExample() {
  const [query, setQuery] = createSignal<string>(queries["Is the window wide?"]);
  const matches = createMediaQuery(query);

  return (
    <Stack gap="sm">
      <Text>Pick a question, then change the window or the system setting.</Text>
      <Group>
        <For each={Object.entries(queries)}>
          {([question, text]) => (
            <Button
              variant="default"
              aria-pressed={query() === text ? "true" : "false"}
              onClick={() => setQuery(text)}
            >
              {question}
            </Button>
          )}
        </For>
      </Group>
      <Readout label="Query" value={query()} />
      <Readout label="Matches" value={matches()} />
    </Stack>
  );
}
