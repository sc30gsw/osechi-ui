import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    display: {
      default: "grid",
      ":has(> [data-combobox-group-label]:only-child)": "none",
    },
    gridTemplateColumns: "minmax(0, 1fr)",
    rowGap: "0.25rem",
  },
  label: {
    color: tokens["--osechi-color-muted"],
    fontSize: `calc(var(--combobox-option-fz, ${tokens["--osechi-font-size-sm"]}) * 6 / 7)`,
    fontWeight: tokens["--osechi-font-weight-medium"],
    padding: "var(--combobox-option-padding, 0.375rem 0.625rem)",
  },
});

export type ComboboxGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The heading of the group, which names it. A group with a label and no options is not shown. */
    label?: JSX.Element;
  }
>;

const defaults = defaultsOf<ComboboxGroupProps>("ComboboxGroup")({});

export function ComboboxGroup(rawProps: ComboboxGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Group");
  const labelId = createUniqueId();
  const label = children(() => props.label);
  const labelled = () => rendersSomething(label());
  const { root, part } = createParts("ComboboxGroup", styles, props, {
    keep: ["children", "label"],
    own: { role: "group" },
    fallback: { "aria-labelledby": () => (labelled() ? labelId : undefined) },
    carried: combobox.carried({ root: "group", label: "groupLabel" }),
  });
  return (
    <div {...root}>
      <Show when={labelled()}>
        <div {...part("label")} id={labelId} data-combobox-group-label="">
          {label()}
        </div>
      </Show>
      {props.children}
    </div>
  );
}

ComboboxGroup.classes = {
  root: stableClass("ComboboxGroup", "root"),
  label: stableClass("ComboboxGroup", "label"),
};
ComboboxGroup.extend = extend<ComboboxGroupProps>;
ComboboxGroup.withProps = withProps(ComboboxGroup);
