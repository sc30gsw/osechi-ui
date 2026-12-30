import { Chip, type ChipGroupProps, Group } from "@osechi/core";

export function Demo(props: ChipGroupProps) {
  return (
    <Chip.Group {...props}>
      <Group>
        <Chip value="Tea">Tea</Chip>
        <Chip value="Coffee">Coffee</Chip>
        <Chip value="Water">Water</Chip>
      </Group>
    </Chip.Group>
  );
}
