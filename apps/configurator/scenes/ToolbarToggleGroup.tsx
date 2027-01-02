import { Toolbar, type ToolbarToggleGroupProps } from "@osechi/core";

export function Demo(props: ToolbarToggleGroupProps) {
  return (
    <Toolbar aria-label="Text formatting">
      <Toolbar.ToggleGroup {...props}>
        <Toolbar.ToggleItem value="left" aria-label="Align left">
          L
        </Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="right" aria-label="Align right">
          R
        </Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  );
}
