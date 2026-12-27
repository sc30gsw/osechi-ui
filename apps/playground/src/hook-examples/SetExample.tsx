import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createSet } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

const teamTags = new Set(["design", "urgent"]);

export function SetExample() {
  const tags = createSet(["draft", "design"]);
  const [typed, setTyped] = createSignal("");
  const tag = () => typed().trim().toLowerCase();
  const isHeld = () => tags().has(tag());
  const add = () => {
    if (tag() === "" || isHeld()) return;
    tags().add(tag());
    setTyped("");
  };

  return (
    <Stack gap="sm">
      <TextInput
        label="New tag"
        description="Press Enter to add it"
        value={typed()}
        error={isHeld() ? "That tag is already there" : undefined}
        onInput={(event) => setTyped(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.isComposing) add();
        }}
      />
      <Group>
        <For each={[...tags()]}>
          {(held) => (
            <Button size="xs" variant="default" onClick={() => tags().delete(held)}>
              Remove {held}
            </Button>
          )}
        </For>
        <Button size="xs" onClick={() => tags().clear()}>
          Remove every tag
        </Button>
      </Group>
      <Readout label="Tags" value={[...tags()].join(", ")} />
      <Readout
        label="Tags the team uses too"
        value={[...tags().intersection(teamTags)].join(", ")}
      />
    </Stack>
  );
}
