import { Pill, PillsInput, type PillsInputFieldProps } from "@osechi/core";

export function Demo(props: PillsInputFieldProps) {
  return (
    <PillsInput label="Tastes">
      <Pill.Group>
        <Pill>Dashi</Pill>
        <PillsInput.Field {...props} />
      </Pill.Group>
    </PillsInput>
  );
}
