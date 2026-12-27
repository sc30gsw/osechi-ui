import { Button, Group, Stack, TextInput } from "@osechi/core";
import {
  createLocalStorage,
  readLocalStorageValue,
  removeLocalStorageValue,
  writeLocalStorageValue,
} from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const key = "playground-greeting";

const save = (value: string) => writeLocalStorageValue({ key, value });
const forget = () => removeLocalStorageValue({ key });

export function LocalStorageValueExample() {
  const [held] = createLocalStorage({ key, defaultValue: "Good morning" });
  const [typed, setTyped] = createSignal("");
  const [stored, setStored] = createSignal("not read yet");

  return (
    <Stack gap="sm">
      <TextInput
        label="New greeting"
        value={typed()}
        onInput={(event) => setTyped(event.currentTarget.value)}
      />
      <Group>
        <Button onClick={() => save(typed())}>Save the greeting</Button>
        <Button variant="default" onClick={forget}>
          Forget the greeting
        </Button>
        <Button
          variant="default"
          onClick={() => setStored(readLocalStorageValue({ key }) ?? "nothing")}
        >
          Read the greeting
        </Button>
      </Group>
      <Readout label="A hook that follows the greeting" value={held()} />
      <Readout label="Stored when last read" value={stored()} />
    </Stack>
  );
}
