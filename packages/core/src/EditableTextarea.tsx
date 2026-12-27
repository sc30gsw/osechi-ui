import { merge, Show, untrack } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { editableFieldLook } from "#/src/editable-field-look.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import {
  createEditableField,
  editableFieldKeeps,
  editableFieldNames,
} from "#/src/create-editable-field.ts";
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
import { TextareaControl } from "#/src/textarea-control.tsx";

const own = stylex.create({
  root: {
    "--input-padding-y": "0.125rem",
    display: "block",
    fieldSizing: "fixed",
    height: {
      default: null,
      ":placeholder-shown": "var(--input-placeholder-height, auto)",
    },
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
    keep: editableFieldKeeps,
    mod: () => ({ autosize: field.autosize }),
    fallback: editableFieldNames(field),
    carried: editable.carried({ root: "input" }),
  });
  const given = createEditableField(editable, props, { multiline: true });
  const control = merge(root, given, {
    ref: [untrack(() => root.ref) ?? [], editable.focus.setField],
    get rows() {
      return props.rows ?? field.minRows;
    },
  });
  return (
    <Show when={controller().editing()}>
      <TextareaControl
        control={control}
        autosize={field.autosize === true}
        followsText={field.autosize === true && env() !== "test"}
        minRows={field.minRows}
        maxRows={field.maxRows}
      />
    </Show>
  );
}

EditableTextarea.classes = { root: stableClass("EditableTextarea", "root") };
EditableTextarea.extend = extend<EditableTextareaProps>;
EditableTextarea.withProps = withProps(EditableTextarea);
