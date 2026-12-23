import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm } from "@osechi/form";
import { For, onSettled } from "solid-js";
import { draftKey } from "#/src/form-examples/draft-key.ts";
import { answered } from "#/src/form-examples/lookups.ts";
import { Readout } from "#/src/form-examples/Readout.tsx";

function LoadedForm() {
  const form = createForm({ initialValues: { customer: "", plan: "" } });
  const load = async () => {
    const values = await answered({ customer: "aya", plan: "yearly" });
    form.setValues(values);
    form.resetDirty(values);
  };

  return (
    <form aria-label="Loaded" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="Customer" {...form.getInputProps("customer")} />
        <TextInput label="Plan" {...form.getInputProps("plan")} />
        <Group>
          <Button onClick={() => void load()}>Load the customer</Button>
        </Group>
        <Readout label="Edited since loading" value={form.isDirty()} />
      </Stack>
    </form>
  );
}

function DraftForm() {
  const form = createForm({
    initialValues: { message: "" },
    onValuesChange: ({ message }) => localStorage.setItem(draftKey, message),
  });
  onSettled(() => {
    form.setValues({ message: localStorage.getItem(draftKey) ?? "" });
  });

  return (
    <form aria-label="Draft" onSubmit={form.onSubmit(() => undefined)}>
      <TextInput
        label="Message"
        description="Kept in this browser until you empty it"
        {...form.getInputProps("message")}
      />
    </form>
  );
}

function CourseForm() {
  const form = createForm({
    initialValues: { courses: [{ dish: "Soup" }, { dish: "Rice" }, { dish: "Fruit" }] },
  });

  return (
    <form aria-label="Courses" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <For each={form.values.courses}>
          {(_, index) => (
            <Group align="end">
              <TextInput
                label={`Course ${index() + 1}`}
                {...form.getInputProps(`courses.${index()}.dish`)}
              />
              <Button
                disabled={index() === 0}
                onClick={() => form.reorderListItem("courses", { from: index(), to: index() - 1 })}
              >{`Move course ${index() + 1} up`}</Button>
            </Group>
          )}
        </For>
        <Readout label="Order" value={form.values.courses.map(({ dish }) => dish).join(", ")} />
      </Stack>
    </form>
  );
}

export function RecipesExample() {
  return (
    <Stack>
      <LoadedForm />
      <DraftForm />
      <CourseForm />
    </Stack>
  );
}
