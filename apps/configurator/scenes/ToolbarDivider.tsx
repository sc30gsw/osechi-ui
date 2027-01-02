import { Toolbar, type ToolbarDividerProps } from "@osechi/core";

export function Demo(props: ToolbarDividerProps) {
  return (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Toggle aria-label="Bold">B</Toolbar.Toggle>
      <Toolbar.Divider {...props} />
      <Toolbar.Toggle aria-label="Italic">I</Toolbar.Toggle>
    </Toolbar>
  );
}
