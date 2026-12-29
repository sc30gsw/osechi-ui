import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import { ComboboxTarget, type ComboboxTargetProps } from "#/src/combobox-targets.tsx";
import { callHandler } from "#/src/call-handler.ts";
import { useComboboxPopover } from "#/src/combobox-popover-context.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { textId } from "#/src/text-id.ts";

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
  /** The button that opens the dropdown, or a function that is given its props and spreads them on the component it returns. It takes the name of its own text, unless `ComboboxPopover` has an `aria-label`. */
  children: ComboboxTargetProps["children"];
};

const defaults = defaultsOf<ComboboxPopoverTargetProps>("ComboboxPopoverTarget")({});

/** @public */
export function ComboboxPopoverTarget(rawProps: ComboboxPopoverTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { store } = useCombobox("ComboboxPopover.Target");
  const popover = useComboboxPopover("ComboboxPopover.Target");
  const id = () => textId(props.id) ?? popover.targetId();
  return (
    <ComboboxTarget
      aria-label={popover.label()}
      aria-labelledby={popover.label() ? undefined : id()}
      {...omit(props, "children", "id", "onClick")}
      id={id()}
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
