import { Editable, type EditablePreviewProps } from "@osechi/core";

export function Demo(props: EditablePreviewProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea">
      <Editable.Preview {...props} />
      <Editable.Input />
    </Editable>
  );
}
