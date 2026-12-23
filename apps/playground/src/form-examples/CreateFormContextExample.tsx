import { Button, Group, Stack, TextInput } from "@osechi/core";
import { isNotEmpty } from "@osechi/form";
import { Readout } from "#/src/form-examples/Readout.tsx";
import {
  createTripForm,
  TripFormProvider,
  useTripForm,
} from "#/src/form-examples/trip-form-context.ts";

function PlaceInput() {
  const form = useTripForm();
  return <TextInput label="Where to" {...form.getInputProps("place")} />;
}

function TripSummary() {
  const form = useTripForm();
  return <Readout label="Trip" value={`${form.values.days} days in ${form.values.place}`} />;
}

export function CreateFormContextExample() {
  const form = createTripForm({
    initialValues: { place: "", days: "3" },
    validate: { place: isNotEmpty("Pick a place") },
  });

  return (
    <TripFormProvider form={form}>
      <form aria-label="Trip" onSubmit={form.onSubmit(() => undefined)}>
        <Stack gap="sm">
          <PlaceInput />
          <TextInput label="How many days" {...form.getInputProps("days")} />
          <Group>
            <Button type="submit">Plan the trip</Button>
          </Group>
          <TripSummary />
        </Stack>
      </form>
    </TripFormProvider>
  );
}
