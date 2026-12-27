import { Show } from "solid-js";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import { useEditable } from "#/src/editable-context.ts";
import { triggerStyles as styles } from "#/src/editable-trigger-styles.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

export type EditableCancelTriggerProps = ElementProps<"button", typeof styles, { type?: never }>;

const defaults = defaultsOf<EditableCancelTriggerProps>("EditableCancelTrigger")({});

export function EditableCancelTrigger(rawProps: EditableCancelTriggerProps) {
  const props = withDefaults(defaults, rawProps);
  const { controller, carried } = useEditable("Editable.CancelTrigger");
  const { root } = createParts("EditableCancelTrigger", styles, props, {
    keep: ["type"],
    carried: carried({ root: "cancelTrigger" }),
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
          controller().cancel();
          callHandler(props.onClick, event);
        }}
      />
    </Show>
  );
}

EditableCancelTrigger.classes = { root: stableClass("EditableCancelTrigger", "root") };
EditableCancelTrigger.extend = extend<EditableCancelTriggerProps>;
EditableCancelTrigger.withProps = withProps(EditableCancelTrigger);
