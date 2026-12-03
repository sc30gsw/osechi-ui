import { Button, Group, type GroupProps } from "@solix/core";

export function Demo(props: GroupProps) {
  return (
    <Group {...props}>
      <Button>First</Button>
      <Button>Second</Button>
      <Button>Third</Button>
    </Group>
  );
}
