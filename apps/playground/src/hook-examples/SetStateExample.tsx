import { Button, Group, Stack } from "@osechi/core";
import { createSetState } from "@osechi/primitives";
import { Readout } from "#/src/form-examples/Readout.tsx";

export function SetStateExample() {
  const [person, setPerson] = createSetState({ name: "Aya", age: 35, job: "Engineer" });

  return (
    <Stack gap="sm">
      <Group>
        <Button onClick={() => setPerson({ name: "Ren" })}>Change the name</Button>
        <Button onClick={() => setPerson({ age: 25, job: "Chef" })}>Change age and job</Button>
        <Button onClick={() => setPerson((current) => ({ age: current.age + 1 }))}>
          One year older
        </Button>
      </Group>
      <Readout label="Person" value={person()} />
    </Stack>
  );
}
