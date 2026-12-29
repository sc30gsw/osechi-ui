import { Editable, type EditableEditTriggerProps } from "@osechi/core";

export function Demo(props: EditableEditTriggerProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea">
      <Editable.Preview />
      <Editable.Input />
      <Editable.EditTrigger {...props}>Edit</Editable.EditTrigger>
    </Editable>
  );
}
