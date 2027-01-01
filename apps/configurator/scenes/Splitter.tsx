import { Splitter, type SplitterProps } from "@osechi/core";

export function Demo(props: SplitterProps) {
  return (
    <Splitter {...props}>
      <Splitter.Pane defaultSize={40} min={20} collapsible mih={160} bg="surface" p="sm">
        Files
      </Splitter.Pane>
      <Splitter.Pane defaultSize={60} min={20} mih={160} bg="surface" p="sm">
        Editor
      </Splitter.Pane>
    </Splitter>
  );
}
