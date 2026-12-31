import { Button, Group, Stack, TextInput } from "@osechi/core";
import {
  createSessionStorage,
  readSessionStorageValue,
  removeSessionStorageValue,
  writeSessionStorageValue,
} from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const key = "playground-draft";

const save = (value: string) => writeSessionStorageValue({ key, value });
const forget = () => removeSessionStorageValue({ key });

export function SessionStorageValueExample() {
  const [held] = createSessionStorage({ key, defaultValue: "An empty page" });
  const [typed, setTyped] = createSignal("");
  const [stored, setStored] = createSignal("not read yet");

  return (
    <Stack gap="sm">
      <TextInput
        label="New draft"
        value={typed()}
        onInput={(event) => setTyped(event.currentTarget.value)}
      />
      <Group>
        <Button onClick={() => save(typed())}>Save the draft</Button>
        <Button variant="default" onClick={forget}>
          Forget the draft
        </Button>
        <Button
          variant="default"
          onClick={() => setStored(readSessionStorageValue({ key }) ?? "nothing")}
        >
          Read the draft
        </Button>
      </Group>
      <Readout label="A hook that follows the draft" value={held()} />
      <Readout label="Stored when last read" value={stored()} />
    </Stack>
  );
}
