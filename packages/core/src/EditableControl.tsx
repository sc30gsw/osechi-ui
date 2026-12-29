import * as stylex from "@stylexjs/stylex";
import { useEditable } from "#/src/editable-context.ts";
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
  root: {
    alignItems: "center",
    display: "inline-flex",
    gap: "0.25rem",
  },
});

export type EditableControlProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<EditableControlProps>("EditableControl")({});

export function EditableControl(rawProps: EditableControlProps) {
  const props = withDefaults(defaults, rawProps);
  const editable = useEditable("Editable.Control");
  const { root } = createParts("EditableControl", styles, props, {
    carried: editable.carried({ root: "control" }),
  });
  return <div {...root} />;
}

EditableControl.classes = { root: stableClass("EditableControl", "root") };
EditableControl.extend = extend<EditableControlProps>;
EditableControl.withProps = withProps(EditableControl);
