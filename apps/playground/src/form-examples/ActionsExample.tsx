import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm, createFormActions, hasLength } from "@osechi/form";

type Seat = { holder: string };

const seatForm = "seat-form";

function SeatForm() {
  const form = createForm({
    name: seatForm,
    initialValues: { holder: "" },
    validate: { holder: hasLength({ min: 2 }, "Two letters or more") },
  });

  return (
    <form aria-label="Seat" onSubmit={form.onSubmit(() => undefined)}>
      <TextInput label="Seat holder" {...form.getInputProps("holder")} />
    </form>
  );
}

function SeatToolbar() {
  const actions = createFormActions<Seat>(seatForm);

  return (
    <Group role="group" aria-label="Seat actions">
      <Button onClick={() => actions.setFieldValue("holder", "Aya")}>Give it to Aya</Button>
      <Button onClick={() => actions.validate()}>Check the seat</Button>
      <Button onClick={() => actions.setErrors({ holder: "Already taken" })}>Refuse it</Button>
      <Button onClick={() => actions.reset()}>Free the seat</Button>
    </Group>
  );
}

export function ActionsExample() {
  return (
    <Stack gap="sm">
      <SeatToolbar />
      <SeatForm />
    </Stack>
  );
}
