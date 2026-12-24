import { Fieldset, type FieldsetProps, TextInput } from "@osechi/core";

export function Demo(props: FieldsetProps) {
  return (
    <Fieldset {...props}>
      <TextInput label="Street" />
      <TextInput label="City" mt="md" />
    </Fieldset>
  );
}
