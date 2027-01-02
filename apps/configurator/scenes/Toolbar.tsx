import { Toolbar, type ToolbarProps } from "@osechi/core";

export function Demo(props: ToolbarProps) {
  return (
    <Toolbar {...props}>
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Toggle active aria-label="Bold">
          B
        </Toolbar.Toggle>
        <Toolbar.Toggle active={false} aria-label="Italic">
          I
        </Toolbar.Toggle>
      </Toolbar.Group>
      <Toolbar.Divider />
      <Toolbar.ToggleGroup type="single" defaultValue="left" aria-label="Alignment">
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
