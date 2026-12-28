import { Editable, type EditableTextareaProps } from "@osechi/core";

export function Demo(props: EditableTextareaProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea" defaultEditing multiline>
      <Editable.Preview />
      <Editable.Textarea {...props} />
    </Editable>
  );
}
