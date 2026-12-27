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
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const own = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
  },
});

const styles = withSharedLook(editableTriggerLook, own);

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
