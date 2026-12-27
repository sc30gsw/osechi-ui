import { Button, Checkbox, Group, Stack, TextInput } from "@osechi/core";
import { createInputState } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function InputStateExample() {
  const [name, onNameInput] = createInputState("");
  const [subscribed, onSubscribedChange] = createInputState(false);

  return (
    <Stack gap="sm">
      <TextInput label="Name" value={name()} onInput={onNameInput} />
      <Checkbox label="Send me the news" checked={subscribed()} onChange={onSubscribedChange} />
      <Group>
        <Button onClick={() => onNameInput("Aya")}>Write Aya</Button>
        <Button onClick={() => onNameInput((current) => current.toUpperCase())}>
          Make it upper case
        </Button>
      </Group>
      <Readout label="Name held" value={name()} />
      <Readout label="News wanted" value={subscribed()} />
    </Stack>
  );
}
