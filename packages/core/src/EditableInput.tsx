import { Show, untrack } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { createEditableField } from "#/src/create-editable-field.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { useEditable } from "#/src/editable-context.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-sm"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: "inherit",
      "::placeholder": `color-mix(in oklab, ${tokens["--osechi-color-text"]} 75%, transparent)`,
    },
    fieldSizing: "content",
    font: "inherit",
    margin: 0,
    maxWidth: "100%",
    minHeight: targetSize.minimum,
    minWidth: "3.75rem",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: "0.125rem",
    paddingInline: "0.375rem",
    textAlign: "inherit",
  },
});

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
