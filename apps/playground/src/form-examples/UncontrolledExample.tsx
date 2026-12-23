import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm, type FormMode } from "@osechi/form";
import { createSignal, Show } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

function ModeForm(props: { mode: FormMode }) {
  const [read, setRead] = createSignal<unknown>("nothing");
  const options = {
    get mode() {
      return props.mode;
    },
    initialValues: { member: false, name: "", card: "" },
  };
  const form = createForm(options);

  return (
    <form aria-label={`${props.mode} form`} onSubmit={form.onSubmit(setRead)}>
      <Stack gap="sm">
        <TextInput label="Visitor" {...form.getInputProps("name")} />
        <label>
          <input
            type="checkbox"
            {...form.getInputProps("member", { type: "checkbox", withError: false })}
          />{" "}
          Member
        </label>
        <Show when={form.values.member}>
          <TextInput label="Member card" {...form.getInputProps("card")} />
        </Show>
        <Group>
          <Button onClick={() => setRead(form.getValues().name)}>Read the visitor</Button>
          <Button onClick={() => form.setFieldValue("name", "Ren")}>Write Ren</Button>
        </Group>
        <Readout label="Mode given" value={options.mode} />
        <Readout label="Live visitor" value={form.values.name} />
        <Readout label="Read visitor" value={read()} />
      </Stack>
    </form>
  );
}

export function UncontrolledExample() {
  return (
    <Stack>
      <p>
        An uncontrolled form takes the same writes and shows the same values as a controlled one.
      </p>
      <ModeForm mode="controlled" />
      <ModeForm mode="uncontrolled" />
    </Stack>
  );
}
