import { Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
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
import { statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-sm"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    display: "inline-flex",
    font: "inherit",
    justifyContent: "center",
    lineHeight: 1,
    margin: 0,
    minHeight: targetSize.minimum,
    minWidth: targetSize.minimum,
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    touchAction: "manipulation",
  },
});

export type EditableEditTriggerProps = ElementProps<
  "button",
  typeof styles,
  {
    /** `disabled` and `readOnly` of the `Editable` disable it. */
    disabled?: never;
    type?: never;
  }
>;

const defaults = defaultsOf<EditableEditTriggerProps>("EditableEditTrigger")({});

export function EditableEditTrigger(rawProps: EditableEditTriggerProps) {
  const props = withDefaults(defaults, rawProps);
  const { controller, carried } = useEditable("Editable.EditTrigger");
  const { root } = createParts("EditableEditTrigger", styles, props, {
    keep: ["disabled", "type"],
    carried: carried({ root: "editTrigger" }),
  });
  return (
    <Show when={!controller().editing()}>
      <button
        {...root}
        {...buttonAttributes({ component: "button" }, undefined)}
        disabled={controller().disabled() || controller().readOnly()}
        onClick={(event) => {
          controller().edit();
          callHandler(props.onClick, event);
        }}
      />
    </Show>
  );
}

EditableEditTrigger.classes = { root: stableClass("EditableEditTrigger", "root") };
EditableEditTrigger.extend = extend<EditableEditTriggerProps>;
EditableEditTrigger.withProps = withProps(EditableEditTrigger);
