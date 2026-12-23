import { Button, Group, Input, Stack, TextInput } from "@osechi/core";
import { createForm, isEmail, isNotEmpty } from "@osechi/form";
import { createSignal, Show } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

export function UseFormExample() {
  const form = createForm({
    initialValues: { email: "", terms: false },
    validate: {
      email: isEmail("Enter an address such as aya@example.com"),
      terms: isNotEmpty("Accept the terms to go on"),
    },
  });
  const [outcome, setOutcome] = createSignal("nothing sent");

  return (
    <form
      aria-label="Newsletter"
      onSubmit={form.onSubmit(
        ({ email }) => setOutcome(`sent to ${email}`),
        (errors) => setOutcome(`held back by ${Object.keys(errors).join(" and ")}`),
      )}
      onReset={form.onReset}
    >
      <Stack gap="sm">
        <TextInput label="Send it to" {...form.getInputProps("email")} />
        <label>
          <input
            type="checkbox"
            {...form.getInputProps("terms", { type: "checkbox", withError: false })}
          />{" "}
          I accept the terms
        </label>
        <Show when={form.errors.terms}>
          <Input.Error>{form.errors.terms}</Input.Error>
        </Show>
        <Group>
          <Button type="submit">Subscribe</Button>
          <Button type="reset" variant="default">
            Start over
          </Button>
        </Group>
        <Readout label="Outcome" value={outcome()} />
      </Stack>
    </form>
  );
}
