import { Button, Group, Radio, Stack, TextInput } from "@osechi/core";
import {
  createField,
  createForm,
  type CreateFieldReturn,
  emailRegexp,
  isNotEmpty,
  when,
} from "@osechi/form";
import { Readout } from "#/src/Readout.tsx";

function WrittenField(props: { label: string; field: CreateFieldReturn<string> }) {
  return (
    <Stack gap="xs">
      <TextInput label={props.label} {...props.field.getInputProps()} />
      <Group>
        <Button onClick={() => void props.field.validate()}>{`Check ${props.label}`}</Button>
        <Button onClick={() => props.field.reset()}>{`Reset ${props.label}`}</Button>
      </Group>
      <Readout label={`${props.label} touched`} value={props.field.isTouched()} />
    </Stack>
  );
}

export function GetFieldExample() {
  const form = createForm({
    initialValues: { gift: false, card: "", size: "", contact: { mail: "" } },
    validate: {
      card: when((values) => values.gift, isNotEmpty("Write the card of a gift")),
      size: isNotEmpty("Choose a size"),
      contact: { mail: (value) => (emailRegexp.test(value) ? null : "Not an address") },
    },
  });
  const coupon = createField({ initialValue: "", validate: isNotEmpty("No coupon") });

  return (
    <form aria-label="Gift box" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <label>
          <input
            type="checkbox"
            {...form.getInputProps("gift", { type: "checkbox", withError: false })}
          />{" "}
          It is a gift
        </label>
        <WrittenField label="Card" field={form.getField("card")} />
        <WrittenField label="Mail" field={form.getField("contact.mail")} />
        <WrittenField label="Coupon" field={coupon} />
        <Radio.Group label="Size" {...form.getInputProps("size")}>
          <Group>
            <Radio value="small" label="Small, sold out" disabled />
            <Radio value="large" label="Large" />
          </Group>
        </Radio.Group>
        <Group>
          <Button onClick={() => form.focusInput("size")}>Go to the size</Button>
          <Button onClick={() => form.focusInput("contact.mail")}>Go to the mail</Button>
        </Group>
        <Readout label="Gift box" value={form.values} />
      </Stack>
    </form>
  );
}
