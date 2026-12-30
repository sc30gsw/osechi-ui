import { Editable, type EditableInputProps } from "@osechi/core";

export function Demo(props: EditableInputProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea" defaultEditing>
      <Editable.Preview />
      <Editable.Input {...props} />
    </Editable>
  );
}
