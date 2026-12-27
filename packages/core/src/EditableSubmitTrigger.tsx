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
