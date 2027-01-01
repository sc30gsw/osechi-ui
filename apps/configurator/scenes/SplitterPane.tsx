import { Splitter, type SplitterPaneProps } from "@osechi/core";

export function Demo(props: SplitterPaneProps) {
  return (
    <Splitter w="100%" h={160}>
      <Splitter.Pane {...props}>Files</Splitter.Pane>
      <Splitter.Pane defaultSize={60} bg="surface" p="sm">
        Editor
      </Splitter.Pane>
    </Splitter>
  );
}
