import { Button, Group, Input, Stack, TextInput } from "@osechi/core";
import { createForm, formRootRule, hasLength } from "@osechi/form";
import { For, Show } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function NestedExample() {
  const form = createForm({
    initialValues: {
      lead: { name: "", role: "" },
      crew: [{ name: "Aya" }, { name: "Ren" }],
    },
    validateInputOnChange: ["crew"],
    validate: {
      lead: { name: hasLength({ min: 2 }, "Two letters or more") },
      crew: {
        [formRootRule]: hasLength({ min: 1 }, "Keep at least one member"),
        name: hasLength({ min: 2 }, "Two letters or more"),
      },
    },
  });

  return (
    <form aria-label="Team" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="Lead's name" {...form.getInputProps("lead.name")} />
        <TextInput label="Lead's role" {...form.getInputProps("lead.role")} />
        <Group>
          <Button onClick={() => form.setFieldValue("lead", { name: "Mio", role: "Chef" })}>
            Set the lead as a whole
          </Button>
        </Group>
        <For each={form.values.crew}>
          {(_, index) => (
            <Group align="end">
              <TextInput
                label={`Member ${index() + 1}`}
                {...form.getInputProps(`crew.${index()}.name`)}
              />
              <Button
                onClick={() => form.removeListItem("crew", index())}
              >{`Remove member ${index() + 1}`}</Button>
            </Group>
          )}
        </For>
        <Show when={form.errors.crew}>{(error) => <Input.Error>{error()}</Input.Error>}</Show>
        <Group>
          <Button onClick={() => form.insertListItem("crew", { name: "" })}>Add a member</Button>
          <Button onClick={() => form.reorderListItem("crew", { from: 0, to: 1 })}>
            Swap the first two
          </Button>
          <Button onClick={() => form.replaceListItem("crew", 0, { name: "Sota" })}>
            Replace the first
          </Button>
          <Button type="submit">Check the team</Button>
        </Group>
        <Readout label="Team values" value={form.values} />
        <Readout label="Team errors" value={Object.keys(form.errors)} />
      </Stack>
    </form>
  );
}
