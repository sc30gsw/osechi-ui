import { children, createMemo, Show, untrack } from "solid-js";
import type { ComponentProps, JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { callHandler } from "#/src/call-handler.ts";
import { createEditable, type EditableController } from "#/src/create-editable.ts";
import { createEditableFocus } from "#/src/create-editable-focus.ts";
import {
  EditableContext,
  type EditablePart,
  type EditablePlaceholder,
} from "#/src/editable-context.ts";
import type { EditableActivationMode, EditableSubmitMode } from "#/src/editable-focus-states.ts";
import { EditableArea } from "#/src/EditableArea.tsx";
import { EditableCancelTrigger } from "#/src/EditableCancelTrigger.tsx";
import { EditableControl } from "#/src/EditableControl.tsx";
import { EditableEditTrigger } from "#/src/EditableEditTrigger.tsx";
import { EditableInput } from "#/src/EditableInput.tsx";
import { EditablePreview } from "#/src/EditablePreview.tsx";
import { EditableSubmitTrigger } from "#/src/EditableSubmitTrigger.tsx";
import { EditableTextarea } from "#/src/EditableTextarea.tsx";
import { rendersSomething } from "#/src/renders-something.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    color: tokens["--osechi-color-text"],
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    gap: tokens["--osechi-spacing-xs"],
    maxWidth: "100%",
  },
});

export type EditableProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Names the field. A preview that is a button is named by it and the text, or by it alone when the preview has children. */
    "aria-label"?: ComponentProps<"div">["aria-label"];
    /** What `createEditable` returns. With it the component shows and drives that one, and does not read the props of the same names as its options. */
    controller?: EditableController | null;
    /** The text. While it is given, the app keeps the text and `onChange` asks it for each change. */
    value?: string;
    /** The text it starts with when no `value` is given. */
    defaultValue?: string;
    /** Called with the new text at each change, also when a cancel gives the old text back. */
    onChange?: (value: string) => void;
    /** Called with the text when an edit is submitted, also when the text did not change. */
    onValueCommit?: (value: string) => void;
    /** Called when an edit is cancelled, with the text it had as the edit started. */
    onValueRevert?: (value: string) => void;
    /** Whether it is being edited. While it is given, the app keeps it and `onEditingChange` asks for each change. */
    editing?: boolean;
    /** Whether it is being edited at the start when no `editing` is given. */
    defaultEditing?: boolean;
    onEditingChange?: (editing: boolean) => void;
    /** What starts an edit on the preview. `focus` takes a click too. Enter and Space start one in every mode but `none`. */
    activationMode?: EditableActivationMode;
    /** What submits an edit: Enter, leaving the component, both or neither. A field of several lines takes Ctrl+Enter or Cmd+Enter. */
    submitMode?: EditableSubmitMode;
    /** Selects the text as an edit starts. */
    selectOnFocus?: boolean;
    /** Edits in a `textarea`, for a text of several lines. */
    multiline?: boolean;
    /** Makes the `textarea` as high as its text. */
    autosize?: boolean;
    /** The height of the `textarea` in rows, and with `autosize` its least height. */
    minRows?: number;
    /** The greatest height of an `autosize` textarea, in rows, past which it scrolls. */
    maxRows?: number;
    /** Shown while the text is empty: one text for the field and the preview, or one for each. */
    placeholder?: string | EditablePlaceholder;
    /** Starts no edit, and disables the field and `Editable.EditTrigger`. */
    disabled?: boolean;
    /** Starts no edit, makes the field read-only and disables `Editable.EditTrigger`. */
    readOnly?: boolean;
    /** Marks the field as required. */
    required?: boolean;
    /** The most characters the field takes. */
    maxLength?: number;
    /** The name under which a form sends the text, also while it is not being edited. */
    name?: string;
    /** Gives the element that takes the focus after an edit ends in any way but leaving the component. Without it the preview takes it, or the first control in the component when the preview takes no focus. */
    finalFocusRef?: () => HTMLElement | null | undefined;
    /** A layout of your own, made of the parts of `Editable`, in place of the field and the preview. */
    children?: JSX.Element;
  },
  EditablePart
>;

const defaults = defaultsOf<EditableProps>("Editable")({
  activationMode: "focus",
  submitMode: "both",
  selectOnFocus: true,
  multiline: false,
  autosize: false,
});

function EditableLayout(props: { children: JSX.Element; multiline: boolean }) {
  const layout = children(() => props.children);
  return (
    <Show
      when={rendersSomething(layout())}
      fallback={
        <>
          <Show when={props.multiline} fallback={<EditableInput />}>
            <EditableTextarea />
          </Show>
          <EditablePreview />
        </>
      }
    >
      {layout()}
    </Show>
  );
}

export function Editable(rawProps: EditableProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const given = createMemo(() => props.controller ?? undefined);
  const own = createEditable({
    value: () => (given() ? undefined : props.value),
    get defaultValue() {
      return props.defaultValue;
    },
    onChange: (value) => props.onChange?.(value),
    onValueCommit: (value) => props.onValueCommit?.(value),
    onValueRevert: (value) => props.onValueRevert?.(value),
    editing: () => (given() ? undefined : props.editing),
    get defaultEditing() {
      return props.defaultEditing;
    },
    onEditingChange: (editing) => props.onEditingChange?.(editing),
    activationMode: () => props.activationMode,
    submitMode: () => props.submitMode,
    selectOnFocus: () => props.selectOnFocus,
    disabled: () => props.disabled,
    readOnly: () => props.readOnly,
  });
  const controller = () => given() ?? own;
  const focus = createEditableFocus(controller, () => props.finalFocusRef?.());
  const { root } = createParts("Editable", styles, props, {
    keep: [
      "activationMode",
      "aria-describedby",
      "aria-label",
      "aria-labelledby",
      "autosize",
      "children",
      "controller",
      "defaultEditing",
      "defaultValue",
      "disabled",
      "editing",
      "finalFocusRef",
      "maxLength",
      "maxRows",
      "minRows",
      "multiline",
      "name",
      "onChange",
      "onEditingChange",
      "onValueCommit",
      "onValueRevert",
      "placeholder",
      "readOnly",
      "required",
      "selectOnFocus",
      "submitMode",
      "value",
    ],
  });
  const field = {
    names: {
      get "aria-label"() {
        return props["aria-label"];
      },
      get "aria-labelledby"() {
        return props["aria-labelledby"];
      },
      get "aria-describedby"() {
        return props["aria-describedby"];
      },
    },
    get placeholder(): EditablePlaceholder {
      const given = props.placeholder;
      return typeof given === "string" ? { edit: given, preview: given } : (given ?? {});
    },
    get multiline() {
      return props.multiline;
    },
    get autosize() {
      return props.autosize;
    },
    get minRows() {
      return props.minRows;
    },
    get maxRows() {
      return props.maxRows;
    },
    get maxLength() {
      return props.maxLength;
    },
    get required() {
      return props.required;
    },
    get name() {
      return props.name;
    },
  };
  return (
    <div
      {...root}
      ref={[untrack(() => root.ref) ?? [], focus.setRoot]}
      onFocusIn={(event) => {
        focus.rootFocused();
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        focus.rootBlurred(event);
        callHandler(props.onFocusOut, event);
      }}
      onMouseDown={(event) => {
        focus.rootPressed(event);
        callHandler(props.onMouseDown, event);
      }}
    >
      <Show when={!controller().editing() && props.name}>
        {(name) => (
          <input
            type="hidden"
            name={name()}
            value={controller().value()}
            disabled={controller().disabled()}
          />
        )}
      </Show>
      <EditableContext
        value={{
          controller,
          focus,
          field,
          carried: carrierOf("Editable", props, theme, { passesUnstyled: true }),
        }}
      >
        <EditableLayout multiline={props.multiline}>{props.children}</EditableLayout>
      </EditableContext>
    </div>
  );
}

Editable.Area = EditableArea;
Editable.Preview = EditablePreview;
Editable.Input = EditableInput;
Editable.Textarea = EditableTextarea;
Editable.Control = EditableControl;
Editable.EditTrigger = EditableEditTrigger;
Editable.SubmitTrigger = EditableSubmitTrigger;
Editable.CancelTrigger = EditableCancelTrigger;
Editable.classes = {
  root: stableClass("Editable", "root"),
  area: stableClass("Editable", "area"),
  preview: stableClass("Editable", "preview"),
  input: stableClass("Editable", "input"),
  control: stableClass("Editable", "control"),
  editTrigger: stableClass("Editable", "editTrigger"),
  submitTrigger: stableClass("Editable", "submitTrigger"),
  cancelTrigger: stableClass("Editable", "cancelTrigger"),
};
Editable.extend = extend<EditableProps>;
Editable.withProps = withProps(Editable);
