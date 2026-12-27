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
    cursor: tokens["--osechi-cursor-type"],
    display: "inline-flex",
    font: "inherit",
    justifyContent: "center",
    lineHeight: 1,
    margin: 0,
    minHeight: targetSize.minimum,
    minWidth: targetSize.minimum,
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

export type EditableSubmitTriggerProps = ElementProps<"button", typeof styles, { type?: never }>;

const defaults = defaultsOf<EditableSubmitTriggerProps>("EditableSubmitTrigger")({});

export function EditableSubmitTrigger(rawProps: EditableSubmitTriggerProps) {
  const props = withDefaults(defaults, rawProps);
  const { controller, carried } = useEditable("Editable.SubmitTrigger");
  const { root } = createParts("EditableSubmitTrigger", styles, props, {
    keep: ["type"],
    carried: carried({ root: "submitTrigger" }),
  });
  return (
    <Show when={controller().editing()}>
      <button
        {...root}
        {...buttonAttributes({ component: "button" }, undefined)}
        onMouseDown={(event) => {
          event.preventDefault();
          callHandler(props.onMouseDown, event);
        }}
        onClick={(event) => {
          controller().submit();
          callHandler(props.onClick, event);
        }}
      />
    </Show>
  );
}

EditableSubmitTrigger.classes = { root: stableClass("EditableSubmitTrigger", "root") };
EditableSubmitTrigger.extend = extend<EditableSubmitTriggerProps>;
EditableSubmitTrigger.withProps = withProps(EditableSubmitTrigger);
