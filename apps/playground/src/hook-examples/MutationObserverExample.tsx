import { Button, Checkbox, Group, Stack } from "@osechi/core";
import { createMutationObserver } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function MutationObserverExample() {
  const [guests, setGuests] = createSignal(1);
  const [firstGuest, setFirstGuest] = createSignal("Aya");
  const [readsNames, setReadsNames] = createSignal(false);
  const [seen, setSeen] = createSignal(0);
  const ref = createMutationObserver(
    () => setSeen((count) => count + 1),
    () => ({ childList: true, characterData: readsNames(), subtree: readsNames() }),
  );

  return (
    <Stack gap="sm">
      <Checkbox
        label="Watch the names too"
        checked={readsNames()}
        onChange={(event) => setReadsNames(event.currentTarget.checked)}
      />
      <Group>
        <Button onClick={() => setGuests((count) => count + 1)}>Add a guest</Button>
        <Button onClick={() => setFirstGuest((name) => (name === "Aya" ? "Ren" : "Aya"))}>
          Rename the first guest
        </Button>
      </Group>
      <ul ref={ref}>
        <li>{firstGuest()}</li>
        <For each={Array.from({ length: guests() - 1 }, (_, index) => index + 2)}>
          {(guest) => <li>Guest {guest}</li>}
        </For>
      </ul>
      <Readout label="Changes seen" value={seen()} />
    </Stack>
  );
}
