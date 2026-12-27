import { Button, Checkbox, Group, Stack, TextInput } from "@osechi/core";
import { createInputState } from "@osechi/primitives";
import { Readout } from "#/src/form-examples/Readout.tsx";

export function InputStateExample() {
  const [name, setName] = createInputState("");
  const [subscribed, setSubscribed] = createInputState(false);

  return (
    <Stack gap="sm">
      <TextInput label="Name" value={name()} onInput={setName} />
      <Checkbox label="Send me the news" checked={subscribed()} onChange={setSubscribed} />
      <Group>
        <Button onClick={() => setName("Aya")}>Write Aya</Button>
        <Button onClick={() => setName((current) => current.toUpperCase())}>
          Make it upper case
        </Button>
      </Group>
      <Readout label="Name held" value={name()} />
      <Readout label="News wanted" value={subscribed()} />
    </Stack>
  );
}
