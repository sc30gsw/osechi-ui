import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm } from "@osechi/form";
import { Readout } from "#/src/Readout.tsx";

export function ErrorsExample() {
  const form = createForm({
    initialValues: { card: "", holder: "" },
    initialErrors: { card: "This card has expired" },
  });

  return (
    <form aria-label="Payment" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="Card number" {...form.getInputProps("card")} />
        <TextInput label="Card holder" {...form.getInputProps("holder")} />
        <Group>
          <Button
            onClick={() => form.setErrors({ card: "The bank said no", holder: "Not the holder" })}
          >
            Refuse both
          </Button>
          <Button
            onClick={() =>
              form.setFieldError(
                "holder",
                <>
                  Write it <strong>as printed</strong>
                </>,
              )
            }
          >
            Explain the holder
          </Button>
          <Button onClick={() => form.setValues({ holder: "Aya" })}>Fill in the holder</Button>
          <Button onClick={() => form.clearFieldError("card")}>Clear the card error</Button>
          <Button onClick={() => form.clearErrors()}>Clear every error</Button>
        </Group>
        <Readout label="Fields with an error" value={Object.keys(form.errors)} />
      </Stack>
    </form>
  );
}
