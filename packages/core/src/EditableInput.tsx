import { Show, untrack } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { editableFieldLook } from "#/src/editable-field-look.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { createEditableField } from "#/src/create-editable-field.ts";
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

const own = stylex.create({
  root: {
    fieldSizing: "content",
    paddingBlock: "0.125rem",
  },
});

const styles = withSharedLook(editableFieldLook, own);

export type EditableInputProps = ElementProps<
  "input",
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

const defaults = defaultsOf<EditableInputProps>("EditableInput")({});

export function EditableInput(rawProps: EditableInputProps) {
  const props = withDefaults(defaults, rawProps);
  const editable = useEditable("Editable.Input");
  const { controller, field } = editable;
  const { root } = createParts("EditableInput", styles, props, {
    keep: ["disabled", "maxlength", "name", "placeholder", "readonly", "required", "value"],
    fallback: {
      "aria-label": () => field.names["aria-label"],
      "aria-labelledby": () => field.names["aria-labelledby"],
      "aria-describedby": () => field.names["aria-describedby"],
    },
    carried: editable.carried({ root: "input" }),
  });
  const given = createEditableField(editable, props, { multiline: false });
  return (
    <Show when={controller().editing()}>
      <input
        {...root}
        {...given()}
        ref={[untrack(() => root.ref) ?? [], editable.focus.setField]}
      />
    </Show>
  );
}

EditableInput.classes = { root: stableClass("EditableInput", "root") };
EditableInput.extend = extend<EditableInputProps>;
EditableInput.withProps = withProps(EditableInput);
