import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm, createFormField } from "@osechi/form";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

type Amount = number | undefined;

const wholeAmount = /^\d+$/;

function AmountInput(props: { label: string; value?: number; onChange?: (value: Amount) => void }) {
  const [typed, setTyped] = createSignal<string>();
  const field = createFormField<Amount>(() => props.onChange, {
    onExternalWrite: () => setTyped(undefined),
  });
  return (
    <TextInput
      label={props.label}
      description={`A whole number, bound to ${field.path()}`}
      value={typed() ?? props.value?.toString() ?? ""}
      onInput={({ currentTarget: { value: text } }) => {
        setTyped(text);
        props.onChange?.(wholeAmount.test(text) ? Number(text) : undefined);
      }}
    />
  );
}

export function CustomInputExample() {
  const form = createForm<{ guests?: number }>({ initialValues: { guests: undefined } });
  return (
    <form aria-label="Table" onReset={form.onReset}>
      <Stack gap="sm">
        <AmountInput label="Guests" {...form.getInputProps("guests")} />
        <Group>
          <Button type="reset">Reset the table</Button>
          <Button variant="default" onClick={() => form.setFieldValue("guests", 4)}>
            A table for 4
          </Button>
        </Group>
        <Readout label="Table" value={form.values} />
      </Stack>
    </form>
  );
}
