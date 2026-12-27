import { Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { editableTriggerLook } from "#/src/editable-trigger-look.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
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
import { tokens } from "#/src/tokens.stylex.ts";

const own = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    cursor: tokens["--osechi-cursor-type"],
  },
});

const styles = withSharedLook(editableTriggerLook, own);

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
