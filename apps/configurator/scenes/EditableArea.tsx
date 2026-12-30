import { Editable, type EditableAreaProps } from "@osechi/core";

export function Demo(props: EditableAreaProps) {
  return (
    <Editable aria-label="Title" defaultValue="Green tea">
      <Editable.Area {...props}>
        <Editable.Preview />
        <Editable.Input />
      </Editable.Area>
    </Editable>
  );
}
