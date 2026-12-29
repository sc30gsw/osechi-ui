import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { ChipGroupContext } from "#/src/chip-context.ts";
import { createChipGroup } from "#/src/chip-group.ts";
import type { ChipValue } from "#/src/chip-types.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: { display: "contents" },
});

export type ChipGroupProps<
  Multiple extends boolean = boolean,
  Value extends ChipValue = ChipValue,
> = ElementProps<
  "div",
  typeof styles,
  {
    /** Lets several chips be on at once. Then `value` and `defaultValue` are arrays, `onChange` is called with one, and the chips are checkboxes in place of radios. */
    multiple?: Multiple;
    /** The value of the chip that is on, `null` for none, or with `multiple` an array of them. The group shows it, and changes only when it does. */
    value?: Multiple extends true ? readonly Value[] : Value | null;
    /** What is on at the start when no `value` is given. A reset of the form does not bring it back. */
    defaultValue?: Multiple extends true ? readonly Value[] : Value | null;
    /** Called with the value a press or an arrow key asks for, and with `multiple` with all of them: the one pressed is added at the end, or taken out. Each keeps the type its `Chip` has it in. */
    onChange?: (value: Multiple extends true ? Value[] : Value) => void;
    /** The name a form sends the value in, for each `Chip` that has none of its own. Made by the library unless given. It does nothing with `multiple`: name each `Chip` itself. */
    name?: string;
    /** The chips, and any element around or between them. The root has no box, so they stand in the layout of the element around the group. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ChipGroupProps>("ChipGroup")({
  multiple: false,
});

export function ChipGroup<Multiple extends boolean = false, Value extends ChipValue = string>(
  rawProps: ChipGroupProps<Multiple, Value>,
) {
  const props = withDefaults(defaults, rawProps);
  const group = createChipGroup(props as Parameters<typeof createChipGroup>[0]);
  const { root } = createParts("ChipGroup", styles, props, {
    keep: ["children", "defaultValue", "multiple", "name", "onChange", "value"],
  });
  return (
    <div {...root} role={props.role ?? (group.multiple() ? "group" : "radiogroup")}>
      <ChipGroupContext value={group}>{props.children}</ChipGroupContext>
    </div>
  );
}

ChipGroup.classes = { root: stableClass("ChipGroup", "root") };
ChipGroup.extend = extend<ChipGroupProps>;
ChipGroup.withProps = withProps(ChipGroup);
