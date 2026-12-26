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
    borderTopColor: tokens["--osechi-color-separator"],
    borderTopStyle: "solid",
    borderTopWidth: "1px",
    fontSize: `var(--combobox-option-fz, ${tokens["--osechi-font-size-sm"]})`,
    marginBottom: "calc(var(--combobox-padding) * -1)",
    marginTop: "var(--combobox-padding)",
    marginInline: "calc(var(--combobox-padding) * -1)",
    padding: "var(--combobox-option-padding, 0.375rem 0.625rem)",
  },
});

export type ComboboxFooterProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ComboboxFooterProps>("ComboboxFooter")({});

export function ComboboxFooter(rawProps: ComboboxFooterProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Footer");
  const { root } = createParts("ComboboxFooter", styles, props, {
    keep: ["children"],
    carried: combobox.carried({ root: "footer" }),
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

ComboboxFooter.classes = { root: stableClass("ComboboxFooter", "root") };
ComboboxFooter.extend = extend<ComboboxFooterProps>;
ComboboxFooter.withProps = withProps(ComboboxFooter);
