import { Toolbar, type ToolbarToggleItemProps } from "@osechi/core";

export function Demo(props: ToolbarToggleItemProps) {
  return (
    <Toolbar aria-label="Text formatting">
      <Toolbar.ToggleGroup type="single" defaultValue="left" aria-label="Alignment">
        <Toolbar.ToggleItem {...props}>Left</Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="right" autoWidth>
          Right
        </Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  );
}
