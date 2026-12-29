import * as stylex from "@stylexjs/stylex";
import { omit } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import { createComboboxTargetProps } from "#/src/create-combobox-target-props.ts";
import { giveRef } from "#/src/give-ref.ts";
import { Input } from "#/src/Input.tsx";
import {
  type InputControlChildren,
  inputFieldKeys,
  type InputFieldProps,
} from "#/src/input-field-props.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    marginBottom: "var(--combobox-padding)",
  },
});

export type ComboboxSearchProps = ElementProps<
  "input",
  typeof styles,
  InputFieldProps &
    InputControlChildren<"input"> & {
      /** Marks the field as invalid. */
      error?: boolean;
      /** Marks the field as succeeded, unless it has an `error`. */
      success?: boolean;
      /** On unless `false`: the field says that it has a listbox and names the selected option. */
      withAriaAttributes?: boolean;
      /** On unless `false`: the arrow keys and Enter work in the field. Escape closes the dropdown it is in either way. */
      withKeyboardNavigation?: boolean;
    },
  "input" | "section" | "bottomSection"
>;

const defaults = defaultsOf<ComboboxSearchProps>("ComboboxSearch", [
  { component: "Input", props: inputFieldKeys },
])({
  withAriaAttributes: true,
  withKeyboardNavigation: true,
});

export function ComboboxSearch(rawProps: ComboboxSearchProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Search");
  const target = createComboboxTargetProps(omit(props, "autocomplete"));
  const { root } = createParts("ComboboxSearch", styles, props, {
    keep: ["children", "withAriaAttributes", "withKeyboardNavigation"],
    carried: combobox.carried({ input: "search" }),
    wraps: Object.keys(Input.classes),
  });
  return (
    <Input
      {...target}
      autocomplete="off"
      {...root}
      size={props.size ?? combobox.size()}
      variant={props.variant}
      onKeyDown={target.onKeyDown}
      onClick={target.onClick}
      ref={(element: HTMLInputElement) => {
        combobox.store.searchRef(element);
        giveRef(props.ref, element);
      }}
    />
  );
}

ComboboxSearch.classes = stableClassesLike("ComboboxSearch", Input.classes);
ComboboxSearch.extend = extend<ComboboxSearchProps>;
ComboboxSearch.withProps = withProps(ComboboxSearch);
