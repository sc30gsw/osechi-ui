import { ColorSchemeToggle, type ColorSchemeToggleProps } from "@osechi/animated";
import { OsechiProvider, Paper } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: ColorSchemeToggleProps) {
  const [panel, setPanel] = createSignal<HTMLElement>();
  return (
    <OsechiProvider getRootElement={panel}>
      <Paper ref={setPanel} p="xl" withBorder>
        <ColorSchemeToggle {...props} />
      </Paper>
    </OsechiProvider>
  );
}
