import { Toolbar, type ToolbarToggleProps } from "@osechi/core";

export function Demo(props: ToolbarToggleProps) {
  return (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Toggle {...props}>Bold</Toolbar.Toggle>
    </Toolbar>
  );
}
