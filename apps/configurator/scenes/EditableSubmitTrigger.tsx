import { Editable, type EditableSubmitTriggerProps } from "@osechi/core";

export function Demo(props: EditableSubmitTriggerProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea" defaultEditing>
      <Editable.Preview />
      <Editable.Input />
      <Editable.SubmitTrigger {...props}>Save</Editable.SubmitTrigger>
    </Editable>
  );
}
