import { merge, Show, untrack } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { editableFieldLook } from "#/src/editable-field-look.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { createEditableField } from "#/src/create-editable-field.ts";
import { useEditable } from "#/src/editable-context.ts";
import { createEnv } from "#/src/env.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { createTextareaSize } from "#/src/textarea-control.tsx";

const own = stylex.create({
  root: {
    "--input-padding-y": "0.125rem",
    display: "block",
    fieldSizing: "fixed",
    overflow: {
      default: null,
      "[data-no-overflow]": "hidden",
    },
    paddingBlock: "var(--input-padding-y)",
    resize: {
      default: null,
      "[data-autosize]": "none",
    },
    width: "100%",
  },
});

const styles = withSharedLook(editableFieldLook, own);

export type EditableTextareaProps = ElementProps<
  "textarea",
  typeof styles,
  {
    children?: never;
    defaultValue?: never;
    disabled?: never;
    maxlength?: never;
    name?: never;
    placeholder?: never;
    readonly?: never;
    required?: never;
    value?: never;
  }
>;

const defaults = defaultsOf<EditableTextareaProps>("EditableTextarea")({});

export function EditableTextarea(rawProps: EditableTextareaProps) {
  const props = withDefaults(defaults, rawProps);
  const editable = useEditable("Editable.Textarea");
  const { controller, field } = editable;
  const env = createEnv();
  const { root } = createParts("EditableTextarea", styles, props, {
    keep: ["disabled", "maxlength", "name", "placeholder", "readonly", "required", "value"],
    mod: () => ({ autosize: field.autosize }),
    fallback: {
      "aria-label": () => field.names["aria-label"],
      "aria-labelledby": () => field.names["aria-labelledby"],
      "aria-describedby": () => field.names["aria-describedby"],
    },
    carried: editable.carried({ root: "input" }),
  });
  const given = createEditableField(editable, props, { multiline: true });
  const { fit, size } = createTextareaSize({
    control: merge(root, given, {
      get rows() {
        return props.rows ?? field.minRows;
      },
    }),
    get followsText() {
      return field.autosize && env() !== "test";
    },
    get minRows() {
      return field.minRows;
    },
    get maxRows() {
      return field.maxRows;
    },
  });
  return (
    <Show when={controller().editing()}>
      <textarea
        {...root}
        {...given()}
        {...size}
        ref={[untrack(() => root.ref) ?? [], editable.focus.setField, fit]}
        data-no-overflow={field.autosize && field.maxRows === undefined ? "" : undefined}
      />
    </Show>
  );
}

EditableTextarea.classes = { root: stableClass("EditableTextarea", "root") };
EditableTextarea.extend = extend<EditableTextareaProps>;
EditableTextarea.withProps = withProps(EditableTextarea);
