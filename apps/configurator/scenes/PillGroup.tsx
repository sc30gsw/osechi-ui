import { Pill, type PillGroupProps } from "@osechi/core";

export function Demo(props: PillGroupProps) {
  return (
    <Pill.Group {...props}>
      <Pill>Green tea</Pill>
      <Pill withRemoveButton>Rice cakes</Pill>
      <Pill withRemoveButton>Seaweed</Pill>
    </Pill.Group>
  );
}
