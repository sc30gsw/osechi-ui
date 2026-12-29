import {
  cancelled,
  edited,
  type EditableAsk,
  type EditableNow,
  type EditableStep,
  startOf,
  submitted,
} from "#/packages/core/src/editable-states.ts";
import {
  type EditableActivationMode,
  type EditableSubmitMode,
  focusAfterExit,
  type PreviewPress,
  startsEdit,
  submitsOn,
  takesPresses,
} from "#/packages/core/src/editable-focus-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const none = -1;
const quiet = { onChange: none, onEditingChange: "none", commits: none, reverts: none };

const inTheValue = "EditableValue";

type ValueKernel = { readonly edited: EditableStep; readonly cancelled: EditableStep };

export function editableValueSuccessors(
  vars: Vars,
  kernel: ValueKernel = { edited, cancelled },
): Successor[] {
  const valueKeeper = stringIn(vars.valueKeeper, inTheValue);
  const editingKeeper = stringIn(vars.editingKeeper, inTheValue);
  const locked = booleanIn(vars.locked, inTheValue);
  const heldStart = numberIn(vars.start, inTheValue);
  const now: EditableNow = {
    value: String(numberIn(vars.value, inTheValue)),
    editing: booleanIn(vars.editing, inTheValue),
    valueAtStart: heldStart === none ? undefined : String(heldStart),
  };

  const kept = (before: string, asked: string) => (valueKeeper === "refuses" ? before : asked);
  const told = (before: string, asked: string) =>
    valueKeeper === "own" && before === asked ? none : Number(asked);
  const to = (after: EditableNow, called: TlaValue = quiet) => {
    const start = startOf(after);
    return {
      ...vars,
      value: Number(after.value),
      editing: after.editing,
      start: start === undefined ? none : Number(start),
      called,
    };
  };
  const answered = (from: EditableNow, ask: EditableAsk | undefined, onChange = none) => {
    if (ask === undefined) return to(from);
    const editing = editingKeeper === "refuses" ? from.editing : ask.editing;
    const reverts = "reverts" in ask ? ask.reverts : undefined;
    return to(
      { ...from, editing, value: reverts === undefined ? from.value : kept(from.value, reverts) },
      {
        onChange: reverts === undefined ? onChange : told(from.value, reverts),
        onEditingChange: String(ask.editing),
        commits: "commits" in ask ? Number(ask.commits) : none,
        reverts: reverts === undefined ? none : Number(reverts),
      },
    );
  };

  const values = ["0", "1"].map((value) => ({
    value,
    written: { ...now, value: kept(now.value, value) },
    onChange: told(now.value, value),
  }));
  return [
    { label: "edit", to: answered(now, kernel.edited(now, locked)) },
    { label: "submit", to: answered(now, submitted(now, locked)) },
    { label: "cancel", to: answered(now, kernel.cancelled(now, locked)) },
    { label: "lock_flip", to: { ...to(now), locked: !locked } },
    ...values.flatMap(({ value, written, onChange }) => [
      { label: `set_${value}`, to: to(written, { ...quiet, onChange }) },
      ...(now.editing
        ? [
            {
              label: `set_${value}_submit`,
              to: answered(written, submitted(written, locked), onChange),
            },
          ]
        : []),
      ...(valueKeeper !== "own" && now.value !== value
        ? [{ label: `write_${value}`, to: to({ ...now, value }) }]
        : []),
    ]),
    ...(editingKeeper === "own"
      ? []
      : [
          {
            label: now.editing ? "app_closes" : "app_opens",
            to: to({ ...now, editing: !now.editing }),
          },
        ]),
  ];
}

const inTheFocus = "EditableFocus";

type Step = Successor & { readonly when: boolean };

type FocusKernel = { readonly submitsOn: typeof submitsOn };

export function editableFocusSuccessors(
  vars: Vars,
  kernel: FocusKernel = { submitsOn },
): Successor[] {
  const locked = booleanIn(vars.locked, inTheFocus);
  const editing = booleanIn(vars.editing, inTheFocus);
  const focus = stringIn(vars.focus, inTheFocus);
  const submitMode = stringIn(vars.submitMode, inTheFocus) as EditableSubmitMode;
  const activationMode = stringIn(vars.activation, inTheFocus) as EditableActivationMode;
  const preview = { activationMode, locked };

  const moved = (place: string) => ({ ...vars, focus: place, ended: "none" });
  const entered = { ...vars, editing: true, focus: "field", ended: "none" };
  const exited = (ended: "submit" | "cancel") => {
    const target = focusAfterExit(booleanIn(vars.final, inTheFocus), preview);
    const stays = focus === "field" || focus === "trigger" ? "nowhere" : focus;
    const first = locked ? stays : "trigger";
    return { ...vars, editing: false, focus: target === "first" ? first : target, ended };
  };
  const pressed = (press: PreviewPress) =>
    startsEdit(press, preview) ? entered : moved(takesPresses(preview) ? "preview" : "nowhere");

  const whileShown = (): Step[] => [
    { label: "click_preview", when: true, to: pressed("click") },
    {
      label: "tab_to_preview",
      when: takesPresses(preview) && focus !== "preview",
      to: pressed("focus"),
    },
    { label: "dblclick_preview", when: startsEdit("dblclick", preview), to: entered },
    { label: "key_on_preview", when: focus === "preview", to: pressed("key") },
    { label: "press_edit", when: !locked, to: entered },
  ];
  const whileEdited = (): Step[] => [
    { label: "tab_to_trigger", when: focus === "field", to: moved("trigger") },
    {
      label: "key_enter",
      when: focus === "field",
      to: kernel.submitsOn("enter", submitMode) ? exited("submit") : moved("field"),
    },
    { label: "key_escape", when: focus === "field", to: exited("cancel") },
    { label: "tab_to_field", when: focus !== "field", to: moved("field") },
    {
      label: "leave",
      when: ["field", "trigger"].includes(focus),
      to: kernel.submitsOn("blur", submitMode)
        ? { ...vars, editing: false, focus: "outside", ended: "submit" }
        : moved("outside"),
    },
    { label: "press_submit", when: true, to: exited("submit") },
    { label: "press_cancel", when: true, to: exited("cancel") },
  ];
  return (editing ? whileEdited() : whileShown())
    .filter(({ when }) => when)
    .map(({ label, to }) => ({ label, to }));
}
