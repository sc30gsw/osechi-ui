import { Editable, type EditableCancelTriggerProps } from "@osechi/core";

export function Demo(props: EditableCancelTriggerProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea" defaultEditing>
      <Editable.Preview />
      <Editable.Input />
      <Editable.CancelTrigger {...props}>Cancel</Editable.CancelTrigger>
    </Editable>
  );
}
