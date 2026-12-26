import * as stylex from "@stylexjs/stylex";
import { callHandler } from "#/src/call-handler.ts";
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
    borderBottomColor: tokens["--osechi-color-separator"],
    borderBottomStyle: "solid",
    borderBottomWidth: "1px",
    fontSize: `var(--combobox-option-fz, ${tokens["--osechi-font-size-sm"]})`,
    marginTop: "calc(var(--combobox-padding) * -1)",
    marginBottom: "var(--combobox-padding)",
    marginInline: "calc(var(--combobox-padding) * -1)",
    padding: "var(--combobox-option-padding, 0.375rem 0.625rem)",
  },
});

export type ComboboxHeaderProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ComboboxHeaderProps>("ComboboxHeader")({});

export function ComboboxHeader(rawProps: ComboboxHeaderProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Header");
  const { root } = createParts("ComboboxHeader", styles, props, {
    keep: ["children"],
    carried: combobox.carried({ root: "header" }),
  });
  return (
    <div
      {...root}
      onMouseDown={(event) => {
        event.preventDefault();
        callHandler(props.onMouseDown, event);
      }}
    >
      {props.children}
    </div>
  );
}

ComboboxHeader.classes = { root: stableClass("ComboboxHeader", "root") };
ComboboxHeader.extend = extend<ComboboxHeaderProps>;
ComboboxHeader.withProps = withProps(ComboboxHeader);
