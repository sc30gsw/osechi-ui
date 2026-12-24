import { Button, Group, Input, Loader, Stack, TextInput } from "@osechi/core";
import { createField, hasLength, isNotEmpty, matches } from "@osechi/form";
import { Show } from "solid-js";
import { nameRefusal } from "#/src/form-examples/lookups.ts";
import { Readout } from "#/src/form-examples/Readout.tsx";

const agreedError = "house-rules-error";

export function CreateFieldExample() {
  const typed = createField({
    initialValue: "",
    validateOnChange: true,
    validate: hasLength({ min: 3 }, "Use three characters or more"),
  });
  const left = createField({
    initialValue: "",
    validateOnBlur: true,
    clearErrorOnChange: false,
    validate: matches(/^\d{3}-\d{4}$/, "Write it as 123-4567"),
  });
  const checked = createField({
    initialValue: "",
    validate: (name, signal) => (name === "" ? "Choose a name first" : nameRefusal(name, signal)),
  });
  const agreed = createField({
    type: "checkbox",
    initialValue: false,
    validateOnChange: true,
    validate: isNotEmpty("Tick the box"),
  });

  return (
    <Stack gap="sm">
      <TextInput label="Checked as you type" {...typed.getInputProps()} />
      <Group>
        <Button onClick={() => typed.reset()}>Reset the field</Button>
        <Button variant="default" onClick={() => typed.resetTouched()}>
          Forget the visit
        </Button>
      </Group>
      <Readout label="Field value" value={typed.getValue()} />
      <Readout label="Field touched" value={typed.isTouched()} />
      <Readout label="Field dirty" value={typed.isDirty()} />
      <TextInput
        label="Checked when you leave"
        description="The message stays until you leave the field again"
        {...left.getInputProps()}
      />
      <TextInput
        label="Checked by a server"
        rightSection={checked.isValidating ? <Loader size="xs" /> : undefined}
        {...checked.getInputProps()}
      />
      <Group>
        <Button loading={checked.isValidating} onClick={() => void checked.validate()}>
          Check the name
        </Button>
      </Group>
      <label>
        <input
          type="checkbox"
          {...agreed.getInputProps({ withError: false })}
          aria-invalid={agreed.error ? "true" : undefined}
          aria-describedby={agreed.error ? agreedError : undefined}
        />{" "}
        I follow the house rules
      </label>
      <Show when={agreed.error}>
        <Input.Error id={agreedError}>{agreed.error}</Input.Error>
      </Show>
      <Readout label="House rules" value={agreed.getValue()} />
    </Stack>
  );
}
