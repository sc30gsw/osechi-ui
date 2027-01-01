import { Text } from "@osechi/core";
import { PickerInputBase, type PickerInputBaseProps } from "@osechi/dates";
import { createSignal } from "solid-js";

export function Demo(props: PickerInputBaseProps) {
  const [asked, setAsked] = createSignal("nothing yet");
  return (
    <>
      <PickerInputBase
        {...props}
        onDropdownChange={(opened) => setAsked(opened ? "to open" : "to close")}
      >
        <Text>What the app draws to pick from</Text>
      </PickerInputBase>
      <Text>The last press asked: {asked()}</Text>
    </>
  );
}
