import { merge, Show, untrack } from "solid-js";
import { createEditableField } from "#/src/create-editable-field.ts";
import { useEditable } from "#/src/editable-context.ts";
import { fieldStyles as styles } from "#/src/editable-field-styles.ts";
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
  const control = merge(root, given, {
    get ref() {
      return [untrack(() => root.ref) ?? [], editable.focus.setField];
    },
    get rows() {
      return props.rows ?? field.minRows;
    },
  });
  return (
    <Show when={controller().editing()}>
      <TextareaControl
        control={control}
        autosize={field.autosize}
        followsText={field.autosize && env() !== "test"}
        minRows={field.minRows}
        maxRows={field.maxRows}
      />
    </Show>
  );
}

EditableTextarea.classes = { root: stableClass("EditableTextarea", "root") };
EditableTextarea.extend = extend<EditableTextareaProps>;
EditableTextarea.withProps = withProps(EditableTextarea);
