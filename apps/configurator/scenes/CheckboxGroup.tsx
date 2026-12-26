import { Checkbox, type CheckboxGroupProps, Stack } from "@osechi/core";

export function Demo(props: CheckboxGroupProps) {
  return (
    <Checkbox.Group {...props}>
      <Stack>
        <Checkbox label="Tokyo" value="Tokyo" />
        <Checkbox label="Osaka" value="Osaka" />
        <Checkbox label="Kyoto" value="Kyoto" />
      </Stack>
    </Checkbox.Group>
  );
}
