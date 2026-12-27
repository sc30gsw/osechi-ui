import { merge, Show, untrack } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { createEditableField } from "#/src/create-editable-field.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { useEditable } from "#/src/editable-context.ts";
import { createEnv } from "#/src/env.ts";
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
import { createTextareaSize } from "#/src/textarea-control.tsx";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--input-padding-y": "0.125rem",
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
    display: "block",
    fieldSizing: "fixed",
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
    overflow: {
      default: null,
      "[data-no-overflow]": "hidden",
    },
    paddingBlock: "var(--input-padding-y)",
    paddingInline: "0.375rem",
    resize: {
      default: null,
      "[data-autosize]": "none",
    },
    textAlign: "inherit",
    width: "100%",
  },
});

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
