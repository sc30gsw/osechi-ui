import { callHandler } from "#/src/call-handler.ts";
import { createHeldText } from "#/src/create-held-text.ts";
import type { useEditable } from "#/src/editable-context.ts";
import { submitsOn } from "#/src/editable-focus-states.ts";
import { answerEscape } from "#/src/modal-escape.ts";

type FieldHandlers = {
  readonly onInput?: unknown;
  readonly onCompositionStart?: unknown;
  readonly onCompositionEnd?: unknown;
  readonly onKeyDown?: unknown;
};

export const editableFieldKeeps = [
  "disabled",
  "maxlength",
  "name",
  "placeholder",
  "readonly",
  "required",
  "value",
] as const;

export const editableFieldNames = ({ names }: ReturnType<typeof useEditable>["field"]) => ({
  "aria-label": () => names["aria-label"],
  "aria-labelledby": () => names["aria-labelledby"],
  "aria-describedby": () => names["aria-describedby"],
  "data-osechi-stop-propagation": () => "true",
});

const composingKeyCode = 229;

const composes = (event: KeyboardEvent) => event.isComposing || event.keyCode === composingKeyCode;

export function createEditableField(
  { controller, field }: ReturnType<typeof useEditable>,
  props: FieldHandlers,
  { multiline }: { readonly multiline: boolean },
) {
  const heldText = createHeldText({
    get value() {
      return controller().value();
    },
    onInput: (event: InputEvent & { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
      controller().setValue(event.currentTarget.value);
      callHandler(props.onInput, event);
    },
    get onCompositionStart() {
      return props.onCompositionStart;
    },
    get onCompositionEnd() {
      return props.onCompositionEnd;
    },
  });
  const onKeyDown = (event: KeyboardEvent) => {
    if (!composes(event)) {
      const { cancel, submit, submitMode } = controller();
      const submits = event.key === "Enter" && (!multiline || event.metaKey || event.ctrlKey);
      if (submits && submitsOn("enter", submitMode())) {
        event.preventDefault();
        submit();
      } else if (event.key === "Escape") {
        event.preventDefault();
        answerEscape(event);
        cancel();
      }
    }
    callHandler(props.onKeyDown, event);
  };
  return () => ({
    ...heldText(),
    onKeyDown,
    value: controller().value(),
    defaultValue: controller().value(),
    disabled: controller().disabled(),
    readonly: controller().readOnly(),
    required: field.required,
    maxlength: field.maxLength,
    name: field.name,
    placeholder: field.placeholder.edit,
  });
}
