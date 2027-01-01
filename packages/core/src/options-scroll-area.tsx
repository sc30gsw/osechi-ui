import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { useCombobox } from "#/src/combobox-context.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";

const styles = stylex.create({
  area: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
    minHeight: 0,
  },
  shared: {
    display: { default: null, '[data-floating-height="viewport"]': "flex" },
    flexDirection: "column",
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

export const besideTheSearch = (unstyled: boolean | undefined) =>
  unstyled ? undefined : compiledClass(styles.shared);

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
