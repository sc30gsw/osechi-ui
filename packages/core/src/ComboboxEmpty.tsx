import * as stylex from "@stylexjs/stylex";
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
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-muted"],
    fontSize: `var(--combobox-option-fz, ${tokens["--osechi-font-size-sm"]})`,
    padding: "var(--combobox-option-padding, 0.375rem 0.625rem)",
    textAlign: "center",
  },
});

export type ComboboxEmptyProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ComboboxEmptyProps>("ComboboxEmpty")({});

export function ComboboxEmpty(rawProps: ComboboxEmptyProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Empty");
  const { root } = createParts("ComboboxEmpty", styles, props, {
    keep: ["children"],
    carried: combobox.carried({ root: "empty" }),
  });
  return <div {...root}>{props.children}</div>;
}

ComboboxEmpty.classes = { root: stableClass("ComboboxEmpty", "root") };
ComboboxEmpty.extend = extend<ComboboxEmptyProps>;
ComboboxEmpty.withProps = withProps(ComboboxEmpty);
