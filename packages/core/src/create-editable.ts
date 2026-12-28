import { type Accessor, createEffect, flush, onCleanup, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import type { EditableActivationMode, EditableSubmitMode } from "#/src/editable-focus-states.ts";
import { cancelled, edited, type EditableStep, startOf, submitted } from "#/src/editable-states.ts";
import { createShownValue, landUserFocus } from "#/src/shown-value.ts";

/** @public */
export type EditableOptions = {
  /** The text. While it is given, the app keeps the text and `onChange` asks it for each change. */
  value?: MaybeAccessor<string | undefined>;
  /** The text it starts with when no `value` is given. */
  defaultValue?: string;
  /** Called with the new text at each change, also when a cancel gives the old text back. */
  onChange?: (value: string) => void;
  /** Called with the text when an edit is submitted, also when the text did not change. */
  onValueCommit?: (value: string) => void;
  /** Called when an edit is cancelled, with the text it had as the edit started. */
  onValueRevert?: (value: string) => void;
  /** Whether it is being edited. While it is given, the app keeps it and `onEditingChange` asks for each change. */
  editing?: MaybeAccessor<boolean | undefined>;
  /** Whether it is being edited at the start when no `editing` is given. */
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  /** What starts an edit on the preview. `focus` takes a click too, and is used unless given. Enter and Space start one in every mode but `none`. */
  activationMode?: MaybeAccessor<EditableActivationMode | undefined>;
  /** What submits an edit: Enter, leaving the component, both or neither. `both` unless given. A field of several lines takes Ctrl+Enter or Cmd+Enter. */
  submitMode?: MaybeAccessor<EditableSubmitMode | undefined>;
  /** Selects the text as an edit starts. `true` unless given. */
  selectOnFocus?: MaybeAccessor<boolean | undefined>;
  /** Starts no edit, and disables the field and `Editable.EditTrigger`. */
  disabled?: MaybeAccessor<boolean | undefined>;
  /** Starts no edit, makes the field read-only and disables `Editable.EditTrigger`. */
  readOnly?: MaybeAccessor<boolean | undefined>;
};

/** @public */
export type EditableController = {
  readonly value: Accessor<string>;
  readonly editing: Accessor<boolean>;
  readonly activationMode: Accessor<EditableActivationMode>;
  readonly submitMode: Accessor<EditableSubmitMode>;
  readonly selectOnFocus: Accessor<boolean>;
  readonly disabled: Accessor<boolean>;
  readonly readOnly: Accessor<boolean>;
  /** Starts an edit, unless `disabled` or `readOnly`. */
  readonly edit: () => void;
  /** Ends the edit and calls `onValueCommit`. Does nothing when there is no edit. */
  readonly submit: () => void;
  /** Ends the edit, gives back the text it started with and calls `onValueRevert`. Does nothing when there is no edit. */
  readonly cancel: () => void;
  /** Changes the text. A `submit` right after it commits this text, unless the app refuses or changes it. */
  readonly setValue: (value: string) => void;
};

/**
 * Holds a text that is shown until the user edits it, then submits or cancels the edit. Give what
 * it returns to an `Editable` as `controller`, so that buttons outside it can drive it.
 *
 * ```tsx
 * const title = createEditable({ defaultValue: "Untitled", onValueCommit: save });
 * return (
 *   <>
 *     <Editable controller={title} aria-label="Title" />
 *     <button onClick={title.edit}>Rename</button>
 *   </>
 * );
 * ```
 * @public
 */
export function createEditable(options: EditableOptions = {}): EditableController {
  const [value, askForValue, valueIsGiven] = createShownValue<string>({
    value: () => access(options.value),
    defaultValue: () => options.defaultValue,
    finalValue: "",
    onChange: (next) => options.onChange?.(next),
  });
  const [editing, askForEditing, editingIsGiven] = createShownValue<boolean>({
    value: () => access(options.editing),
    defaultValue: () => options.defaultEditing,
    finalValue: false,
    onChange: (next) => {
      if (!untrack(editingIsGiven)) landUserFocus();
      options.onEditingChange?.(next);
    },
  });
  const heldValue = createAskedValue(value, askForValue);
  const heldEditing = createAskedValue(editing, askForEditing);
  const disabled = () => access(options.disabled) ?? false;
  const readOnly = () => access(options.readOnly) ?? false;
  const owner = { live: true };
  onCleanup(() => {
    owner.live = false;
  });

  let valueAtStart: string | undefined;
  const now = () => ({ value: heldValue.now(), editing: heldEditing.now(), valueAtStart });
  createEffect(
    () => [heldEditing.answered(), editing()] as const,
    () => {
      valueAtStart = startOf(now());
    },
  );

  const landEarlierAsks = () => {
    if (heldValue.waits() || heldEditing.waits()) flush();
  };
  const take = (step: EditableStep) =>
    untrack(() => {
      if (!owner.live) return;
      landEarlierAsks();
      const ask = step(now(), disabled() || readOnly());
      if (ask === undefined) return;
      if (ask.editing) {
        valueAtStart = heldValue.waits() && valueIsGiven() ? undefined : heldValue.now();
      }
      heldEditing.ask(ask.editing);
      if ("commits" in ask) options.onValueCommit?.(ask.commits);
      if ("reverts" in ask) {
        heldValue.ask(ask.reverts);
        options.onValueRevert?.(ask.reverts);
      }
    });

  return {
    value,
    editing,
    activationMode: () => access(options.activationMode) ?? "focus",
    submitMode: () => access(options.submitMode) ?? "both",
    selectOnFocus: () => access(options.selectOnFocus) ?? true,
    disabled,
    readOnly,
    edit: () => take(edited),
    submit: () => take(submitted),
    cancel: () => take(cancelled),
    setValue: (next) =>
      untrack(() => {
        if (!owner.live) return;
        if (heldEditing.waits()) flush();
        heldValue.ask(next);
      }),
  };
}
