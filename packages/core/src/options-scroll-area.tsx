import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";

export function OptionsScrollArea(
  props: ScrollAreaAutosizeProps & { readonly maxDropdownHeight: string | number },
): JSX.Element {
  const combobox = useCombobox("OptionsScrollArea");
  const given = omit(props, "maxDropdownHeight");
  return (
    <ScrollArea.Autosize
      mah={
        combobox.floatingHeight() === "viewport"
          ? "var(--combobox-floating-options-max-height)"
          : props.maxDropdownHeight
      }
      type="scroll"
      scrollbarSize="var(--combobox-padding)"
      offsetScrollbars="y"
      {...given}
    />
  );
}
