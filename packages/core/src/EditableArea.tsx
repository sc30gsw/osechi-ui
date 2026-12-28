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
    minWidth: 0,
  },
});

export type EditableAreaProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<EditableAreaProps>("EditableArea")({});

export function EditableArea(rawProps: EditableAreaProps) {
  const props = withDefaults(defaults, rawProps);
  const editable = useEditable("Editable.Area");
  const { root } = createParts("EditableArea", styles, props, {
    carried: editable.carried({ root: "area" }),
  });
  return <div {...root} />;
}

EditableArea.classes = { root: stableClass("EditableArea", "root") };
EditableArea.extend = extend<EditableAreaProps>;
EditableArea.withProps = withProps(EditableArea);
