import { Radio, type RadioCardProps, Group, Text } from "@osechi/core";

export function Demo(props: RadioCardProps) {
  return (
    <Radio.Card {...props}>
      <Group wrap="nowrap">
        <Radio.Indicator />
        <Text>Breakfast in the room</Text>
      </Group>
    </Radio.Card>
  );
}
