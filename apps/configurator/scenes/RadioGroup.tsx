import { Radio, type RadioGroupProps, Stack } from "@osechi/core";

export function Demo(props: RadioGroupProps) {
  return (
    <Radio.Group {...props}>
      <Stack>
        <Radio label="Tokyo" value="Tokyo" />
        <Radio label="Osaka" value="Osaka" />
        <Radio label="Kyoto" value="Kyoto" />
      </Stack>
    </Radio.Group>
  );
}
