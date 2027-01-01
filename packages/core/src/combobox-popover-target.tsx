import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import { ComboboxTarget, type ComboboxTargetProps } from "#/src/combobox-targets.tsx";
import { callHandler } from "#/src/call-handler.ts";
import { useComboboxPopover } from "#/src/combobox-popover-context.ts";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type ComboboxPopoverTargetProps = Omit<
  ComboboxTargetProps,
  | "autocomplete"
  | "children"
  | "targetType"
  | "withAriaAttributes"
  | "withExpandedAttribute"
  | "withKeyboardNavigation"
> & {
  /** The button that opens the dropdown, or a function that is given its props and spreads them on the component it returns. It takes the name of its own text, unless `ComboboxPopover` has an `aria-label`. An `Input` in its place has the name of its label, and takes its `id` from this part. */
  children: ComboboxTargetProps["children"];
};

const defaults = defaultsWithoutLook<ComboboxPopoverTargetProps>("ComboboxPopoverTarget")({});

/** @public */
export function ComboboxPopoverTarget(rawProps: ComboboxPopoverTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { store } = useCombobox("ComboboxPopover.Target");
  const popover = useComboboxPopover("ComboboxPopover.Target");
  popover.giveTargetId(() => props.id);
  const isAField = () => store.target()?.localName === "input";
  return (
    <ComboboxTarget
      aria-label={popover.label()}
      aria-labelledby={popover.label() || isAField() ? undefined : popover.targetId()}
      {...omit(props, "children", "id", "onClick")}
      id={popover.targetId()}
      targetType="button"
      onClick={(event: MouseEvent) => {
        store.toggleDropdown("mouse");
        callHandler(props.onClick, event);
      }}
    >
      {props.children}
    </ComboboxTarget>
  );
}

ComboboxPopoverTarget.extend = extend<ComboboxPopoverTargetProps>;
ComboboxPopoverTarget.withProps = withProps(ComboboxPopoverTarget);
