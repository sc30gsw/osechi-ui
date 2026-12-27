import { Button, Group, Stack } from "@osechi/core";
import { createMap } from "@osechi/primitives";
import { For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

const startingVotes = [
  ["Sushi", 4],
  ["Ramen", 7],
] as const;

export function MapExample() {
  const votes = createMap<string, number>(startingVotes);

  return (
    <Stack gap="sm">
      <ul>
        <For each={[...votes().keys()]}>
          {(dish) => (
            <li>
              <Group gap="xs">
                {dish}: {votes().get(dish)}
                <Button
                  size="xs"
                  variant="default"
                  onClick={() => votes().set(dish, (votes().get(dish) ?? 0) + 1)}
                >
                  Vote for {dish}
                </Button>
                <Button size="xs" variant="default" onClick={() => votes().delete(dish)}>
                  Take {dish} off
                </Button>
              </Group>
            </li>
          )}
        </For>
      </ul>
      <Group>
        <Button disabled={votes().has("Tempura")} onClick={() => votes().set("Tempura", 0)}>
          Put Tempura on the list
        </Button>
        <Button variant="default" onClick={() => votes().clear()}>
          Clear the list
        </Button>
      </Group>
      <Readout label="Dishes" value={votes().size} />
    </Stack>
  );
}
