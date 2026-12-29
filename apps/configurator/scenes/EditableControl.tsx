import { Editable, type EditableControlProps } from "@osechi/core";

export function Demo(props: EditableControlProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea">
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control {...props}>
        <Editable.EditTrigger>Edit</Editable.EditTrigger>
        <Editable.SubmitTrigger>Save</Editable.SubmitTrigger>
        <Editable.CancelTrigger>Cancel</Editable.CancelTrigger>
      </Editable.Control>
    </Editable>
  );
}
