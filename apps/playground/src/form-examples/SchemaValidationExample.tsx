import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm, schemaResolver, type StandardSchema } from "@osechi/form";
import { createSignal } from "solid-js";
import { answered } from "#/src/form-examples/lookups.ts";
import { Readout } from "#/src/form-examples/Readout.tsx";

type Parcel = { sender: string; to: { postcode: string } };

function issuesOf({ sender, to }: Parcel) {
  return [
    ...(sender === "" ? [{ message: "Say who sends it", path: ["sender"] }] : []),
    ...(/^\d{7}$/.test(to.postcode)
      ? []
      : [{ message: "Seven digits, no dash", path: ["to", { key: "postcode" }] }]),
  ];
}

const parcelSchema: StandardSchema = {
  "~standard": { validate: (value) => ({ issues: issuesOf(value as Parcel) }) },
};

const askedSchema: StandardSchema = {
  "~standard": { validate: (value) => answered({ issues: issuesOf(value as Parcel) }) },
};

function ParcelForm(props: { name: string; schema: StandardSchema; sync: boolean }) {
  const [outcome, setOutcome] = createSignal("nothing sent");
  const [answers, setAnswers] = createSignal("not asked");
  const form = createForm({
    initialValues: { sender: "", to: { postcode: "" } },
    validate: (values: Parcel) => schemaResolver(props.schema, { sync: props.sync })(values),
  });

  return (
    <form
      aria-label={props.name}
      onSubmit={form.onSubmit(({ to }) => setOutcome(`sent to ${to.postcode}`))}
    >
      <Stack gap="sm">
        <TextInput label="Sender" {...form.getInputProps("sender")} />
        <TextInput label="Postcode" {...form.getInputProps("to.postcode")} />
        <Group>
          <Button type="submit" loading={form.submitting}>
            Send
          </Button>
          <Button
            variant="default"
            onClick={() => setAnswers(form.isValid() instanceof Promise ? "later" : "at once")}
          >
            Ask the schema
          </Button>
        </Group>
        <Readout label="Answers" value={answers()} />
        <Readout label="Parcel" value={outcome()} />
      </Stack>
    </form>
  );
}

export function SchemaValidationExample() {
  return (
    <Stack>
      <ParcelForm name="Checked at once" schema={parcelSchema} sync />
      <ParcelForm name="Checked elsewhere" schema={askedSchema} sync={false} />
    </Stack>
  );
}
