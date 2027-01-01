import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";

const styles = stylex.create({
  area: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
  },
  option: {
    minHeight: {
      default: null,
      "@media (pointer: coarse)": "2.5rem",
    },
  },
});

export const roomForAFinger = (unstyled: boolean | undefined) =>
  unstyled ? undefined : compiledClass(styles.option);

type OptionsScrollAreaProps = {
  readonly maxDropdownHeight: string | number;
  readonly unstyled: boolean | undefined;
  readonly scrollAreaProps?: Omit<ScrollAreaAutosizeProps, "children">;
  readonly children: JSX.Element;
};

export function OptionsScrollArea(props: OptionsScrollAreaProps) {
  const combobox = useCombobox("OptionsScrollArea");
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
      class={props.unstyled ? undefined : compiledClass(styles.area)}
      {...props.scrollAreaProps}
    >
      {props.children}
    </ScrollArea.Autosize>
  );
}

export function startFromTheActiveOption(store: ComboboxStore) {
  store.updateSelectedOptionIndex("active", { scrollIntoView: true, skipIfPending: true });
}

export function selectAsItOpens(store: ComboboxStore, onOpened: () => (() => void) | undefined) {
  createEffect(store.dropdownOpened, (opened) => {
    if (opened) return onOpened();
    const resetting = setTimeout(() => store.resetSelectedOption());
    return () => clearTimeout(resetting);
  });
}
