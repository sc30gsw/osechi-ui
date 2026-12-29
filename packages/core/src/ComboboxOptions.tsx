import * as stylex from "@stylexjs/stylex";
import { createEffect, createUniqueId, untrack } from "solid-js";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import { comboboxLength } from "#/src/combobox-sizes.ts";
import { comboboxOptionsVariables } from "#/src/ComboboxOptions.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--combobox-option-fz": tokens["--osechi-font-size-sm"],
    "--combobox-option-padding": "0.375rem 0.625rem",
    boxSizing: "border-box",
    display: "grid",
    fontFamily: tokens["--osechi-font-family"],
    gridTemplateColumns: "minmax(0, 1fr)",
    overscrollBehavior: "contain",
    rowGap: "0.25rem",
  },
});

export type ComboboxOptionsProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The `id` of the element that labels the list. */
    labelledBy?: string;
  }
>;

const defaults = defaultsOf<ComboboxOptionsProps>(comboboxOptionsVariables)({});

export function ComboboxOptions(rawProps: ComboboxOptionsProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Options");
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  createEffect(id, (listId) => {
    const { store } = combobox;
    store.setListId(listId);
    return () => {
      if (untrack(store.listId) === listId) store.setListId(null);
    };
  });
  const { root } = createParts(comboboxOptionsVariables, styles, props, {
    keep: ["children", "labelledBy"],
    variables: {
      "combobox-option-fz": combobox.size,
      "combobox-option-padding": () => comboboxLength(combobox.size(), "optionPadding"),
    },
    carried: combobox.carried({ root: "options" }),
  });
  return (
    <div
      {...root}
      id={id()}
      role="listbox"
      tabindex={props.tabindex ?? -1}
      aria-labelledby={props.labelledBy ?? root["aria-labelledby"]}
      onMouseDown={keepsTheFocus(() => props.onMouseDown)}
    >
      {props.children}
    </div>
  );
}

ComboboxOptions.classes = { root: stableClass("ComboboxOptions", "root") };
ComboboxOptions.extend = extend<ComboboxOptionsProps>;
ComboboxOptions.withProps = withProps(ComboboxOptions);
