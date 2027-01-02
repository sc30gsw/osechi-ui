import { Toolbar, type ToolbarGroupProps } from "@osechi/core";

export function Demo(props: ToolbarGroupProps) {
  return (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Group {...props}>
        <Toolbar.Toggle aria-label="Bold">B</Toolbar.Toggle>
        <Toolbar.Toggle aria-label="Italic">I</Toolbar.Toggle>
      </Toolbar.Group>
    </Toolbar>
  );
}
