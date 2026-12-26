import { Checkbox, type CheckboxCardProps, Group, Text } from "@osechi/core";

export function Demo(props: CheckboxCardProps) {
  return (
    <Checkbox.Card {...props}>
      <Group wrap="nowrap">
        <Checkbox.Indicator />
        <Text>Breakfast in the room</Text>
      </Group>
    </Checkbox.Card>
  );
}
