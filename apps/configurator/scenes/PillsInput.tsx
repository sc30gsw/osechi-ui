import { Pill, PillsInput, type PillsInputProps } from "@osechi/core";

export function Demo(props: PillsInputProps) {
  return (
    <PillsInput {...props}>
      <Pill.Group disabled={props.disabled}>
        <Pill withRemoveButton>Dashi</Pill>
        <Pill withRemoveButton>Kelp</Pill>
        <PillsInput.Field placeholder="Add a taste" />
      </Pill.Group>
    </PillsInput>
  );
}
