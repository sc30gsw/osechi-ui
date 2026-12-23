import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm, type TouchTrigger } from "@osechi/form";
import { createSignal } from "solid-js";
import { answered } from "#/src/form-examples/lookups.ts";
import { Readout } from "#/src/form-examples/Readout.tsx";

function ProfileForm() {
  const [saved, setSaved] = createSignal(0);
  const form = createForm({
    initialValues: { city: "Kyoto", street: "" },
    initialTouched: { street: true },
  });

  return (
    <form
      aria-label="Profile"
      onSubmit={form.onSubmit(async () => {
        await answered(undefined);
        form.resetDirty();
        setSaved((count) => count + 1);
      })}
    >
      <Stack gap="sm">
        <TextInput label="City" {...form.getInputProps("city")} />
        <TextInput label="Street" {...form.getInputProps("street")} />
        <Readout label="City touched" value={form.isTouched("city")} />
        <Readout label="City dirty" value={form.isDirty("city")} />
        <Readout label="Any touched" value={form.isTouched()} />
        <Readout label="Any dirty" value={form.isDirty()} />
        <Readout label="Submitting" value={form.submitting} />
        <Readout label="Times saved" value={saved()} />
        <Group>
          <Button onClick={() => form.resetTouched()}>Reset touched</Button>
          <Button onClick={() => form.resetDirty()}>Reset dirty</Button>
          <Button type="submit" disabled={!form.isDirty()} loading={form.submitting}>
            Save the profile
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

function Touch(props: { trigger: TouchTrigger }) {
  const form = createForm({
    initialValues: { word: "" },
    get touchTrigger() {
      return props.trigger;
    },
  });

  return (
    <>
      <TextInput label={`Word, trigger ${props.trigger}`} {...form.getInputProps("word")} />
      <Group>
        <Button onClick={() => form.setFieldValue("word", "rice")}>
          {`Write with trigger ${props.trigger}`}
        </Button>
      </Group>
      <Readout label={`Touched, trigger ${props.trigger}`} value={form.isTouched("word")} />
    </>
  );
}

export function StatusExample() {
  return (
    <Stack>
      <ProfileForm />
      <Touch trigger="focus" />
      <Touch trigger="change" />
    </Stack>
  );
}
